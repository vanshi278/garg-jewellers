"""AI 'photoshoot' via Google Gemini.

Two kinds of call:
  * describe()       — cheap text model looks at the owner's photos and returns
                       the piece kind, a factual description and a readiness
                       hint. The owner checks/edits this before any image is made.
  * generate_image() — image model re-photographs the piece from a prompt built
                       per product by app/services/prompting.py.

Without GEMINI_API_KEY everything runs in STUB mode (the owner's own photo,
enhanced) so the workflow stays testable — and stub/failed images are labelled
as such, never passed off as AI. Spend is metered by app/services/ai_budget.py.
"""
from __future__ import annotations

import base64
import json
import logging

import httpx

from app.config import settings
from app.services import imaging, prompting

log = logging.getLogger("garg.genai")

API_ROOT = "https://generativelanguage.googleapis.com/v1beta/models"
TIMEOUT = 90.0


class GenAIError(Exception):
    """A Gemini call failed; message is safe to show the owner (no key).

    maybe_charged: Google may have done the work (timed out waiting, or it
    answered without an image), so the budget must keep counting the call."""

    def __init__(self, msg: str, *, maybe_charged: bool = False):
        super().__init__(msg)
        self.maybe_charged = maybe_charged


# ---- describe ---------------------------------------------------------------
def describe(images: list[bytes], ctx: prompting.PieceContext) -> dict:
    """Returns {"kind", "description", "hint", "ai": bool}. Raises GenAIError
    on a failed real call (so the caller doesn't charge for it)."""
    guess = prompting.infer_kind(ctx.name, ctx.category)
    if not settings.gemini_enabled:
        return {
            "kind": guess,
            "description": None,
            "hint": None if len(images) >= 2 else
            "Add one more photo from a different angle for a better result.",
            "finish": None,
            "ai": False,
        }
    body = {
        "contents": [{"parts": [{"text": prompting.describe_prompt(ctx)}, *_parts(images)]}],
        "generationConfig": {"responseMimeType": "application/json", "temperature": 0.2},
    }
    payload = _post(settings.gemini_text_model, body)
    text = _first_text(payload) or ""
    try:
        data = json.loads(text)
    except json.JSONDecodeError:
        data = {"description": text.strip()[:800]}
    kind = data.get("kind") if data.get("kind") in prompting.KINDS else None
    # The owner's category wins when it clearly names a kind; the AI fills in
    # when the category is vague ("Sets", "New arrivals").
    if guess != "other":
        kind = guess
    hint = (data.get("hint") or "").strip()
    return {
        "kind": kind or guess,
        "description": (data.get("description") or "").strip()[:1200] or None,
        "hint": None if not hint or hint.upper().startswith("OK") else hint[:300],
        "finish": data.get("finish") if data.get("finish") in prompting.SEEN_FINISHES else None,
        "ai": True,
    }


def write_text(images: list[bytes], prompt: str) -> str:
    """Customer-facing copy from photos + a prompt. Raises GenAIError."""
    if not settings.gemini_enabled:
        raise GenAIError("AI is off (no Gemini key)")
    payload = _post(settings.gemini_text_model, {
        "contents": [{"parts": [{"text": prompt}, *_parts(images)]}],
        "generationConfig": {
            "temperature": 0.6,
            "maxOutputTokens": 1000,
            # Hidden "thinking" is billed as output; this task doesn't need it.
            "thinkingConfig": {"thinkingBudget": 0},
        },
    })
    text = (_first_text(payload) or "").strip()
    stopped = _block_reason(payload)
    if not text or stopped:
        raise GenAIError(f"The AI didn't finish writing ({stopped or 'empty answer'})",
                         maybe_charged=True)
    return text


# ---- images -----------------------------------------------------------------
def generate_image(
    images: list[bytes], prompt: str, aspect: str = "1:1", main: bytes | None = None
) -> bytes:
    """One real Gemini image. `main` is the approved main photo the piece must be
    copied from. Raises GenAIError on failure (caller decides on a labelled
    fallback and does not charge)."""
    if not settings.gemini_enabled:
        raise GenAIError("AI is off (no Gemini key)")
    parts: list[dict] = [{"text": prompt}, {"text": "REFERENCE PHOTOS of the real piece:"},
                         *_parts(images)]
    if main:
        parts += [{"text": "MAIN PHOTO (approved):"}, *_parts([main])]
    base = {
        "contents": [{"parts": parts}],
        "generationConfig": {"responseModalities": ["TEXT", "IMAGE"]},
    }
    with_aspect = json.loads(json.dumps(base))
    with_aspect["generationConfig"]["imageConfig"] = {"aspectRatio": aspect}
    try:
        payload = _post(settings.gemini_image_model, with_aspect)
    except GenAIError as e:
        # Older models reject imageConfig — retry once without it.
        if "imageConfig" in str(e) or "aspect" in str(e).lower():
            payload = _post(settings.gemini_image_model, base)
        else:
            raise
    img = _first_image(payload)
    if not img:
        reason = _first_text(payload) or _block_reason(payload) or "no image returned"
        raise GenAIError(f"Gemini returned no image ({reason[:160]})", maybe_charged=True)
    return img


def stub_image(images: list[bytes], index: int = 0) -> bytes | None:
    """The owner's own photo, enhanced — used when AI is off or a call failed."""
    variants = _stub_variants(images)
    return variants[index % len(variants)] if variants else None


def diagnose() -> dict:
    """Owner diagnostic: make a minimal Gemini image call and report the raw
    outcome (status + error text, never the key) so failures are visible."""
    if not settings.gemini_enabled:
        return {"enabled": False}
    out: dict = {"enabled": True, "image_model": settings.gemini_image_model}
    try:
        body = {
            "contents": [{"parts": [{"text": "Generate a small photo of a red apple on white."}]}],
            "generationConfig": {"responseModalities": ["TEXT", "IMAGE"]},
        }
        r = httpx.post(
            f"{API_ROOT}/{settings.gemini_image_model}:generateContent",
            params={"key": settings.gemini_api_key}, json=body, timeout=TIMEOUT,
        )
        out["status"] = r.status_code
        if r.status_code == 200:
            out["got_image"] = _first_image(r.json()) is not None
        else:
            out["error"] = r.text[:600]
    except Exception as e:  # noqa: BLE001
        out["exception"] = f"{type(e).__name__}: {str(e)[:300]}"
    return out


# ---- internals --------------------------------------------------------------
def _post(model: str, body: dict) -> dict:
    try:
        r = httpx.post(
            f"{API_ROOT}/{model}:generateContent",
            params={"key": settings.gemini_api_key}, json=body, timeout=TIMEOUT,
        )
    except httpx.HTTPError as e:
        never_sent = isinstance(e, (httpx.ConnectError, httpx.ConnectTimeout))
        raise GenAIError(
            f"Could not reach Gemini ({type(e).__name__})", maybe_charged=not never_sent
        ) from e
    if r.status_code != 200:
        msg = _error_message(r)
        log.warning("Gemini %s -> %s: %s", model, r.status_code, msg)
        if r.status_code == 429:
            msg = ("Google is refusing image requests for this account: billing isn't active "
                   "yet, or its limit is used up. Check billing in AI Studio. (" + msg[:120] + ")")
        raise GenAIError(f"Gemini error {r.status_code}: {msg[:300]}")
    return r.json()


def _error_message(r: httpx.Response) -> str:
    try:
        return r.json().get("error", {}).get("message") or r.text
    except ValueError:
        return r.text


def _parts(images: list[bytes]) -> list[dict]:
    return [
        {"inline_data": {"mime_type": "image/jpeg", "data": base64.b64encode(b).decode()}}
        for b in images
    ]


def _first_text(payload: dict) -> str | None:
    for cand in payload.get("candidates", []):
        for part in cand.get("content", {}).get("parts", []):
            if "text" in part:
                return part["text"]
    return None


def _block_reason(payload: dict) -> str | None:
    fb = payload.get("promptFeedback", {}).get("blockReason")
    if fb:
        return f"blocked: {fb}"
    for cand in payload.get("candidates", []):
        if cand.get("finishReason") not in (None, "STOP"):
            return f"stopped: {cand['finishReason']}"
    return None


def _first_image(payload: dict) -> bytes | None:
    for cand in payload.get("candidates", []):
        for part in cand.get("content", {}).get("parts", []):
            data = part.get("inline_data", {}).get("data") or part.get("inlineData", {}).get("data")
            if data:
                return base64.b64decode(data)
    return None


def _stub_variants(images: list[bytes]) -> list[bytes]:
    if not images:
        return []
    return [jpeg for _l, jpeg in imaging.generate_variants(images[0])] or [images[0]]
