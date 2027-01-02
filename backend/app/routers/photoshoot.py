"""Owner AI photoshoot (owner-gated).

Flow:
  1. POST /products/{id}/photoshoot  — upload 1-4 reference photos. The AI looks
     at them and returns the piece kind, a factual description and a readiness
     hint (status "described"). No images yet; costs ~₹0.10.
  2. Owner checks the description, confirms the kind and answers that kind's
     size questions (necklace length, earring drop, bangle size, ...).
  3. POST /photoshoot/{job}/generate — makes ONE main photo (white packshot)
     from the product data + answers (app/services/prompting.py).
  4. Owner checks it against the real piece: redo until right.
  5. POST /photoshoot/{job}/set — makes the other shots the owner ticked, each
     copied from that main photo, so the back, colour and details match.
  6. Review: approve (adds to gallery) / redo one shot with a correction.

Every paid call is metered against the monthly rupee budget
(app/services/ai_budget.py); over budget = HTTP 402 and nothing is sent.
"""
from __future__ import annotations

import logging
from concurrent.futures import ThreadPoolExecutor
from threading import Lock

import httpx
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from fastapi.concurrency import run_in_threadpool
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.config import settings
from app.core.deps import require_owner
from app.database import get_db
from app.models.catalogue import Product
from app.models.photoshoot import GenerationCandidate, GenerationJob
from app.schemas.photoshoot import (
    BudgetOut,
    BudgetUpdate,
    GenerateRequest,
    JobOut,
    PreviewOut,
    RegenerateRequest,
    RejectRequest,
    SetRequest,
)
from app.schemas.admin import WriteDescription, WrittenDescription
from app.services import ai_budget, copywriting, genai, imaging, prompting, storage

router = APIRouter(
    prefix="/api/admin",
    tags=["admin-photoshoot"],
    dependencies=[Depends(require_owner)],
)

ALLOWED = {"image/jpeg", "image/png", "image/webp"}
MAX_BYTES = 6 * 1024 * 1024
MAX_REFS = 4
PARALLEL = 3  # concurrent Gemini image calls per set

log = logging.getLogger("garg.photoshoot")
_own_photo_lock = Lock()


# ---------------------------------------------------------------- helpers
def _load_job(db: Session, job_id: int) -> GenerationJob | None:
    return db.scalar(
        select(GenerationJob)
        .where(GenerationJob.id == job_id)
        .options(selectinload(GenerationJob.candidates))
    )


def _job_or_404(db: Session, job_id: int) -> GenerationJob:
    job = _load_job(db, job_id)
    if job is None:
        raise HTTPException(status_code=404, detail="Job not found")
    return job


def _product_or_404(db: Session, product_id: int) -> Product:
    product = db.scalar(
        select(Product).where(Product.id == product_id).options(selectinload(Product.category))
    )
    if product is None:
        raise HTTPException(status_code=404, detail="Product not found")
    return product


def _ensure_budget(db: Session, *, images: int = 0, texts: int = 0) -> None:
    try:
        ai_budget.ensure(db, images=images, texts=texts)
    except ai_budget.BudgetExceeded as e:
        raise HTTPException(status_code=402, detail=str(e)) from e


async def _read_refs(files: list[UploadFile]) -> list[bytes]:
    refs: list[bytes] = []
    for f in files[:MAX_REFS]:
        if (f.content_type or "") not in ALLOWED:
            raise HTTPException(status_code=415, detail="Only JPG, PNG or WebP images")
        data = await f.read()
        if len(data) > MAX_BYTES:
            raise HTTPException(status_code=413, detail="Each image must be under 6 MB")
        refs.append(data)
    if not refs:
        raise HTTPException(status_code=400, detail="Upload at least one reference photo")
    return refs


def _reserve(db: Session, kind: str, count: int, job_id: int | None) -> list[int]:
    try:
        return ai_budget.reserve(db, kind, count, job_id)
    except ai_budget.BudgetExceeded as e:
        raise HTTPException(status_code=402, detail=str(e)) from e


def _shrink(data: bytes) -> bytes:
    try:
        return imaging.shrink(data)
    except Exception:  # noqa: BLE001 — unreadable here; let the AI try the original
        return data


def _fetch(url: str) -> bytes | None:
    try:
        r = httpx.get(url, timeout=30.0)
        r.raise_for_status()
        return r.content
    except Exception:  # noqa: BLE001 — the caller decides what a missing photo means
        return None


def _fetch_refs(job: GenerationJob) -> list[bytes]:
    """Re-download the stored reference images for (re)generation."""
    got = (_fetch(url) for url in job.reference_urls or [])
    return [_shrink(b) for b in got if b]  # a missing ref just means fewer refs


def _main_photo(job: GenerationJob) -> GenerationCandidate | None:
    """The latest main photo the owner approved in this photoshoot."""
    label = prompting.SHOTS[prompting.MAIN_SHOT]
    done = [c for c in job.candidates
            if c.label == label and c.approved and c.source in ("ai", "stub")]
    return max(done, key=lambda c: c.id, default=None)


def _add_to_gallery(product: Product, url: str) -> None:
    product.hidden_images = [u for u in (product.hidden_images or []) if u != url]
    if url not in (product.images or []):
        product.images = [*(product.images or []), url]


def _remembered_answers(product: Product, kind: str) -> dict:
    """Size answers saved last time, if they were for the same kind."""
    saved = product.size_details or {}
    if saved.get("kind") != kind:
        return {}
    return prompting.clean_answers(kind, saved)


def _describe_into(db: Session, job: GenerationJob, product: Product, refs: list[bytes]) -> None:
    """Run the 'AI looks at the photos' step and store the result on the job."""
    ctx = prompting.context_for(product)
    held = _reserve(db, "text", 1, job.id)
    try:
        res = genai.describe([_shrink(b) for b in refs], ctx)
    except genai.GenAIError as e:
        if not e.maybe_charged:
            ai_budget.release(db, held)
        # The owner can still write the description and continue.
        job.last_error = f"Couldn't analyse the photos: {e}"
        kind = prompting.infer_kind(ctx.name, ctx.category)
        job.piece_kind = job.piece_kind or kind
        job.size_answers = job.size_answers or _remembered_answers(product, job.piece_kind)
        return
    job.last_error = None
    job.piece_kind = res["kind"]
    job.piece_description = res["description"] or job.piece_description
    job.readiness_hint = res["hint"]
    job.finish_seen = res["finish"]
    job.size_answers = job.size_answers or _remembered_answers(product, res["kind"])


def _inputs(db: Session, job: GenerationJob, body: GenerateRequest, product: Product):
    """Validate the owner's step-2 inputs and save them on the job + product."""
    kind = body.piece_kind
    if kind not in prompting.KINDS:
        raise HTTPException(status_code=422, detail=f"Unknown piece type: {kind}")
    answers = prompting.clean_answers(kind, body.size_answers)
    missing = prompting.missing_required(kind, answers)
    if missing:
        raise HTTPException(
            status_code=422,
            detail="Please answer the size question(s) first: " + "; ".join(missing),
        )
    job.piece_kind = kind
    job.size_answers = answers
    job.piece_description = (body.piece_description or "").strip() or None
    if body.extra_prompt is not None:
        job.extra_prompt = body.extra_prompt.strip() or None
    # Remember for next time, and fill the product's real size if it was empty.
    product.size_details = {"kind": kind, **answers}
    ctx = prompting.context_for(product, job.piece_description, kind, answers)
    if product.tryon_size_mm is None:
        mm = prompting.main_mm(ctx)
        if mm and mm <= 500:
            product.tryon_size_mm = round(mm, 1)
    return ctx


def _make_shot(
    refs: list[bytes], ctx, key: str, extra: str | None, feedback: str | None, idx: int,
    main: bytes | None = None,
):
    """Returns (label, jpeg|None, source, error, charged). Never raises. A failed
    shot has no image; the caller decides whether to fall back. `main` is the
    approved main photo every other shot is copied from."""
    label = prompting.SHOTS[key]
    if not settings.gemini_enabled:
        return label, _own_photo(refs, ctx, key, idx), "stub", None, False
    if main and prompting.is_free(ctx, key):
        try:
            return label, _stamp(main, ctx, key), "ai", None, False
        except Exception as e:  # noqa: BLE001
            log.exception("Shot %s failed", key)
            return label, None, "fallback", f"Unexpected problem ({type(e).__name__})", False
    prompt = prompting.build_prompt(
        ctx, key, extra=extra, feedback=feedback, from_main=main is not None
    )
    try:
        img = genai.generate_image(refs, prompt, main=main)
        # Stored at a tenth of the PNG's size: the shop loads much faster.
        img = _stamp(img, ctx, key) if key == "dimension" else imaging.to_jpeg(img)
        return label, img, "ai", None, True
    except genai.GenAIError as e:
        return label, None, "fallback", str(e), e.maybe_charged
    except Exception as e:  # noqa: BLE001 — unknown state: keep it counted
        log.exception("Shot %s failed", key)
        return label, None, "fallback", f"Unexpected problem ({type(e).__name__})", True


def _stamp(img: bytes, ctx, key: str) -> bytes:
    spec = prompting.dimension_spec(ctx) if key == "dimension" else None
    if not spec:
        return img
    words, axis = spec
    return imaging.annotate_dimension(img, words, axis, prompting.max_dim_ratio(ctx))


def _own_photo(refs: list[bytes], ctx, key: str, idx: int) -> bytes | None:
    """The owner's photo, enhanced. One at a time: it is memory-hungry."""
    with _own_photo_lock:
        img = genai.stub_image(refs, idx)
        return _stamp(img, ctx, key) if img else None


def _store(db: Session, job: GenerationJob, results) -> list[str]:
    errors: list[str] = []
    for label, img, source, err, _charged in results:
        if err:
            errors.append(f"{label}: {err}")
        if img:
            db.add(GenerationCandidate(
                job_id=job.id, label=label, url=storage.save_bytes(img, ".jpg"), source=source,
            ))
    return errors


# ----------------------------------------------------------- description
def _photos_of_real_piece(db: Session, product: Product, limit: int = 3) -> list[str]:
    """The owner's own photos first; AI pictures only if there is nothing else."""
    images = [u for u in product.images or [] if "placehold.co" not in u]
    made = set(db.scalars(
        select(GenerationCandidate.url).join(GenerationJob)
        .where(GenerationJob.product_id == product.id)
    ))
    own = [u for u in images if u not in made]
    if not own:
        refs = db.scalar(
            select(GenerationJob.reference_urls).where(GenerationJob.product_id == product.id)
            .order_by(GenerationJob.id.desc()).limit(1)
        )
        own = list(refs or [])
    return (own or images)[:limit]


@router.post("/products/{product_id}/write-description", response_model=WrittenDescription)
def write_description(product_id: int, body: WriteDescription, db: Session = Depends(get_db)):
    """A full description from the owner's few words and the photos (one text
    call). Returned for the owner to check; nothing is saved here."""
    product = _product_or_404(db, product_id)
    notes = (body.notes or "").strip()
    if not settings.gemini_enabled:
        raise HTTPException(status_code=503, detail="AI is off on the server, so please type the description.")
    urls = _photos_of_real_piece(db, product)
    if not notes and not urls:
        raise HTTPException(status_code=422, detail="Add a photo or type a few words first.")
    _ensure_budget(db, texts=1)
    photos = []
    for raw in filter(None, map(_fetch, urls)):
        try:
            photos.append(imaging.shrink(raw, 1024))
        except Exception:  # noqa: BLE001 — skip an unreadable photo
            log.warning("Unreadable photo on product %s", product_id)
    if not notes and not photos:
        raise HTTPException(status_code=502, detail="Couldn't open the photos. Please try again.")
    prompt = copywriting.prompt(prompting.context_for(product), notes, len(photos))
    held = _reserve(db, "text", 1, None)
    try:
        text = copywriting.tidy(genai.write_text(photos, prompt))
    except genai.GenAIError as e:
        if not e.maybe_charged:
            ai_budget.release(db, held)
        raise HTTPException(status_code=502, detail=f"Couldn't write the description: {e}") from e
    return WrittenDescription(description=text)


# ---------------------------------------------------------------- budget
@router.get("/ai-budget", response_model=BudgetOut)
def get_budget(db: Session = Depends(get_db)):
    return ai_budget.status(db)


@router.put("/ai-budget", response_model=BudgetOut)
def update_budget(body: BudgetUpdate, db: Session = Depends(get_db)):
    try:
        ai_budget.set_limit(db, body.limit_inr)
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e)) from e
    return ai_budget.status(db)


@router.get("/photoshoot/size-questions")
def size_questions():
    """Per-kind size questions, kind labels and the shots, for the admin form."""
    return {
        # The shots made from the main photo, and the kinds whose dimension
        # photo costs nothing because it reuses the main photo.
        "set_shots": [{"key": k, "label": v} for k, v in prompting.SHOTS.items()
                      if k != prompting.MAIN_SHOT],
        "main_label": prompting.SHOTS[prompting.MAIN_SHOT],
        "free_dimension_kinds": [
            k for k in prompting.KINDS
            if prompting.is_free(prompting.PieceContext(kind=k), "dimension")
        ],
        "kinds": [{"key": k, "label": prompting.KIND_LABELS[k]} for k in prompting.KINDS],
        "questions": prompting.SIZE_QUESTIONS,
    }


# ---------------------------------------------------------------- flow
@router.post("/products/{product_id}/photoshoot", response_model=JobOut, status_code=201)
async def start_photoshoot(
    product_id: int,
    files: list[UploadFile] = File(...),
    extra_prompt: str | None = Form(None),
    db: Session = Depends(get_db),
):
    """Step 1: upload references; the AI describes the piece (no images yet)."""
    product = _product_or_404(db, product_id)
    refs = await _read_refs(files)
    _ensure_budget(db, texts=1)
    ref_urls = [storage.save_bytes(b, ".jpg") for b in refs]
    job = GenerationJob(
        product_id=product_id,
        extra_prompt=(extra_prompt or "").strip() or None,
        reference_urls=ref_urls,
        status="described",
    )
    db.add(job)
    db.flush()
    await run_in_threadpool(_describe_into, db, job, product, refs)
    db.commit()
    return _load_job(db, job.id)


@router.post("/photoshoot/{job_id}/add-references", response_model=JobOut)
async def add_references(
    job_id: int,
    files: list[UploadFile] = File(...),
    db: Session = Depends(get_db),
):
    """Owner adds more angles (per the AI's hint); the AI looks again."""
    job = _job_or_404(db, job_id)
    product = _product_or_404(db, job.product_id)
    more = await _read_refs(files)
    _ensure_budget(db, texts=1)
    job.reference_urls = [*job.reference_urls, *[storage.save_bytes(b, ".jpg") for b in more]]
    refs = await run_in_threadpool(_fetch_refs, job)
    await run_in_threadpool(_describe_into, db, job, product, refs or more)
    if job.status != "ready":
        job.status = "described"
    db.commit()
    return _load_job(db, job.id)


@router.post("/photoshoot/{job_id}/preview", response_model=PreviewOut)
def preview(job_id: int, body: GenerateRequest, db: Session = Depends(get_db)):
    """The exact prompts that would be sent, and the cost. Free; saves nothing."""
    job = _job_or_404(db, job_id)
    product = _product_or_404(db, job.product_id)
    ctx = _inputs(db, job, body, product)
    db.rollback()  # preview only
    extra = (body.extra_prompt or "").strip() or None
    keys = prompting.shots_for(ctx)
    return {
        "shots": [
            {
                "key": k,
                "label": prompting.SHOTS[k],
                "free": prompting.is_free(ctx, k),
                "prompt": "Made from the main photo: the size is written on it, no AI needed."
                if prompting.is_free(ctx, k) else prompting.build_prompt(
                    ctx, k, extra=extra, from_main=k != prompting.MAIN_SHOT),
            }
            for k in keys
        ],
        "cost_inr": ai_budget.image_cost() * prompting.ai_count(ctx, keys)
        if settings.gemini_enabled else 0,
    }


@router.post("/photoshoot/{job_id}/generate", response_model=JobOut)
def generate(job_id: int, body: GenerateRequest, db: Session = Depends(get_db)):
    """Step 3: make the main photo from the owner-checked inputs. Only this one,
    so a wrong detail costs one image instead of a whole mismatched set."""
    job = _job_or_404(db, job_id)
    product = _product_or_404(db, job.product_id)
    ctx = _inputs(db, job, body, product)
    _run_shots(db, job, ctx, [prompting.MAIN_SHOT], main=None)
    return _load_job(db, job.id)


@router.post("/photoshoot/{job_id}/set", response_model=JobOut)
def generate_set(job_id: int, body: SetRequest, db: Session = Depends(get_db)):
    """Step 5: the owner says the main photo is right; make the ticked shots
    from it. Approves the main photo (adds it to the gallery)."""
    job = _job_or_404(db, job_id)
    product = _product_or_404(db, job.product_id)
    chosen = next((c for c in job.candidates if c.id == body.main_id), None)
    if (
        chosen is None
        or chosen.label != prompting.SHOTS[prompting.MAIN_SHOT]
        or chosen.source not in ("ai", "stub")
    ):
        raise HTTPException(status_code=422, detail="Choose a main photo first")
    ctx = prompting.context_for(product, job.piece_description, job.piece_kind, job.size_answers)
    keys = [k for k in prompting.shots_for(ctx)
            if k in body.shots and k != prompting.MAIN_SHOT]
    if not keys:
        raise HTTPException(status_code=422, detail="Tick at least one photo to make")
    main = _fetch(chosen.url)
    if main is None:
        raise HTTPException(
            status_code=409, detail="Couldn't open the main photo. Please try again."
        )
    _ensure_budget(db, images=prompting.ai_count(ctx, keys))
    chosen.approved = True
    _add_to_gallery(product, chosen.url)
    _run_shots(db, job, ctx, keys, main=main)
    return _load_job(db, job.id)


def _run_shots(
    db: Session, job: GenerationJob, ctx, keys: list[str], *, main: bytes | None
) -> None:
    """Make these shots, meter them and store them on the job."""
    paid = [k for k in keys if not (main and prompting.is_free(ctx, k))]
    _ensure_budget(db, images=len(paid))
    refs = _fetch_refs(job)
    if not refs:
        raise HTTPException(status_code=409, detail="Reference photos are missing — upload them again")

    extra = job.extra_prompt  # read before the commit: the threads must not touch the session
    db.commit()  # keep what the owner typed even if generation fails
    held = dict(zip(paid, _reserve(db, "image", len(paid), job.id))) if paid else {}
    with ThreadPoolExecutor(max_workers=PARALLEL) as pool:
        results = list(pool.map(
            lambda ik: _make_shot(refs, ctx, ik[1], extra, None, ik[0], main),
            enumerate(keys),
        ))
    ai_budget.release(db, [held[k] for k, r in zip(keys, results) if k in held and not r[4]])

    if all(r[3] for r in results):
        # Nothing worked: say why, rather than showing copies of their photo.
        raise HTTPException(
            status_code=502,
            detail=f"No images were made. {results[0][3]} Your description and sizes are saved.",
        )
    results = [
        r if r[1] else (r[0], _own_photo(refs, ctx, keys[i], i), *r[2:])
        for i, r in enumerate(results)
    ]
    errors = _store(db, job, results)
    job.status = "ready"
    job.last_error = (
        f"{len(errors)} of {len(keys)} shots failed and show your own photo instead. "
        + " | ".join(errors)
    )[:1500] if errors else None
    db.commit()


@router.post("/photoshoot/candidates/{cid}/regenerate", response_model=JobOut)
def regenerate_candidate(cid: int, body: RegenerateRequest, db: Session = Depends(get_db)):
    """Regenerate ONE shot (same type) with the reviewer's correction."""
    cand = db.get(GenerationCandidate, cid)
    if cand is None:
        raise HTTPException(status_code=404, detail="Candidate not found")
    job = _job_or_404(db, cand.job_id)
    product = _product_or_404(db, job.product_id)
    key = prompting.LABEL_TO_KEY.get(cand.label, prompting.MAIN_SHOT)
    refs = _fetch_refs(job)
    if not refs:
        raise HTTPException(status_code=409, detail="Reference photos are missing — upload them again")
    ctx = prompting.context_for(product, job.piece_description, job.piece_kind, job.size_answers)
    extra = job.extra_prompt
    main = None
    if key != prompting.MAIN_SHOT and (chosen := _main_photo(job)):
        main = _fetch(chosen.url)
    free = main is not None and prompting.is_free(ctx, key)
    if not free:
        _ensure_budget(db, images=1)
    held = [] if free else _reserve(db, "image", 1, job.id)
    result = _make_shot(refs, ctx, key, extra, body.feedback, 0, main)
    if not result[4]:
        ai_budget.release(db, held)
    if result[2] == "fallback":
        # Don't add another copy of the owner's photo for a failed redo.
        raise HTTPException(status_code=502, detail=f"Redo failed: {result[3]}")
    _store(db, job, [result])
    if body.feedback:
        job.feedback = body.feedback
    db.commit()
    return _load_job(db, job.id)


@router.post("/photoshoot/candidates/{cid}/approve", response_model=JobOut)
def approve(cid: int, db: Session = Depends(get_db)):
    cand = db.get(GenerationCandidate, cid)
    if cand is None:
        raise HTTPException(status_code=404, detail="Candidate not found")
    cand.approved = True
    # Add the approved shot to the product's gallery.
    job = _load_job(db, cand.job_id)
    product = db.get(Product, job.product_id)
    _add_to_gallery(product, cand.url)
    db.commit()
    return _load_job(db, cand.job_id)


@router.post("/photoshoot/candidates/{cid}/reject", response_model=JobOut)
def reject(cid: int, body: RejectRequest, db: Session = Depends(get_db)):
    cand = db.get(GenerationCandidate, cid)
    if cand is None:
        raise HTTPException(status_code=404, detail="Candidate not found")
    cand.comment = body.comment
    job = db.get(GenerationJob, cand.job_id)
    if body.comment:
        job.feedback = body.comment
    db.commit()
    return _load_job(db, cand.job_id)


@router.get("/genai-check")
def genai_check():
    """Diagnose the Gemini connection (owner-only). Reports status, not the key."""
    return genai.diagnose()


@router.get("/products/{product_id}/photoshoots", response_model=list[JobOut])
def list_jobs(product_id: int, db: Session = Depends(get_db)):
    stmt = (
        select(GenerationJob)
        .where(GenerationJob.product_id == product_id)
        .options(selectinload(GenerationJob.candidates))
        .order_by(GenerationJob.created_at.desc())
    )
    return db.scalars(stmt).all()
