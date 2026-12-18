"""Per-product prompts for the AI photoshoot.

Each shot's prompt is assembled from layers, all driven by the product's own
data (so a gold-finish temple mangalsutra and a plain silver band each get the
right instructions):

  1. fidelity     — re-photograph the SAME item, never redesign it
  2. piece        — what the AI saw in the photos (owner-checked description)
  3. finish/metal — from product.finish (silver / oxidised / gold-tone / …)
  4. stones       — from product.stones
  5. scene        — per shot, adapted to the piece kind (ring, earring,
                    necklace + its length, bangle, anklet, nose pin, toe ring)
  6. model/outfit — on-model shot: from audience + occasions + finish
  7. mood         — styled shot background: from finish + occasions + styles
  8. size         — the owner's answers to this kind's size questions
  9. owner note + per-shot correction
 10. avoid list   — finish-specific (silver: no gold tint; gold: don't turn silver)

Pure functions: no I/O, easy to unit test.
"""
from __future__ import annotations

import re
from dataclasses import dataclass, field

# Shot keys in generation order -> human label (labels are stored on candidates
# and shown in admin; keep them stable).
SHOTS: dict[str, str] = {
    "white": "White packshot",
    "lifestyle": "Styled background",
    "on_model": "On model",
    "macro": "Macro detail",
    "dimension": "Dimension",
}
LABEL_TO_KEY = {v: k for k, v in SHOTS.items()}


# ---------------------------------------------------------------- piece kind
# Word-start matching in priority order (same idea as the storefront icons):
# "toe ring" must win over "ring", "nose pin" over "pin", etc.
_KINDS: list[tuple[str, str]] = [
    ("toe_ring", r"\btoe|\bbichhi|\bbichiya"),
    ("anklet", r"\banklet|\bpayal|\bpayel|\bghungroo|\bpajeb"),
    ("nose_pin", r"\bnose|\bnath|\bnosepin|\blaung"),
    ("bangle", r"\bbangle|\bkada|\bkadas|\bcuff|\bchud"),
    ("bracelet", r"\bbracelet|\bhand ?chain"),
    ("earring", r"\bear|\bjhumk|\bstud|\bhoop|\bbali|\bchandbali|\bdangler"),
    ("necklace", r"\bneck|\bpendant|\bchain|\bhaar|\bmangalsutra|\blocket|\bchoker|\bmala"),
    ("ring", r"\bring|\bband\b|\bsolitaire"),
]
KINDS: tuple[str, ...] = tuple(k for k, _ in _KINDS) + ("other",)

KIND_LABELS = {
    "necklace": "Necklace / pendant / mangalsutra",
    "earring": "Earrings",
    "ring": "Ring",
    "bangle": "Bangle / kada",
    "bracelet": "Bracelet",
    "anklet": "Anklet / payal",
    "nose_pin": "Nose pin",
    "toe_ring": "Toe ring (bichhiya)",
    "other": "Other",
}


def infer_kind(name: str, category: str) -> str:
    """Guess the kind from category (the owner's deliberate choice, so first)
    or the name; "other" if unsure."""
    for text in (category, name):
        t = (text or "").lower()
        for kind, pattern in _KINDS:
            if re.search(pattern, t):
                return kind
    return "other"


# ------------------------------------------------------------ size questions
# Each kind of piece is measured differently. The owner is asked only the
# questions for the detected kind (pre-filled from last time), and the answers
# go straight into the prompt so the piece is drawn at true scale.
# type: "choice" (options = [[key, label]]) or "number" (with unit).
BANGLE_SIZES = ("2.2", "2.4", "2.6", "2.8", "2.10")

SIZE_QUESTIONS: dict[str, list[dict]] = {
    "necklace": [
        {"key": "length", "label": "Total length (standard necklace lengths)", "type": "choice",
         "required": True,
         "help": "Measure the whole chain end to end, clasp included",
         "options": [
             ["collar", "Collar · 12–14 in (30–35 cm) — hugs the middle of the neck"],
             ["choker", "Choker · 14–16 in (35–40 cm) — base of the neck"],
             ["princess", "Princess · 17–19 in (43–48 cm) — on the collarbone"],
             ["matinee", "Matinee · 20–24 in (50–60 cm) — upper chest"],
             ["opera", "Opera · 28–34 in (70–86 cm) — at or below the bust"],
             ["rope", "Rope · 35 in+ (90 cm+) — down towards the waist"],
         ]},
        {"key": "pendant_mm", "label": "Pendant height (top to bottom)", "type": "number",
         "unit": "mm", "required": False, "help": "Leave blank if there is no pendant"},
    ],
    "earring": [
        {"key": "drop_mm", "label": "Earring length, top to bottom", "type": "number",
         "unit": "mm", "required": True, "help": "A small stud is ~6–10 mm, a jhumka ~35–60 mm"},
    ],
    "ring": [
        {"key": "top_mm", "label": "Width of the ring's top / design", "type": "number",
         "unit": "mm", "required": True},
        {"key": "ring_size", "label": "Ring size (Indian)", "type": "number", "unit": "",
         "required": False, "help": "Optional — e.g. 12"},
    ],
    "bangle": [
        {"key": "bangle_size", "label": "Bangle size", "type": "choice", "required": True,
         "options": [[s, s] for s in BANGLE_SIZES]},
        {"key": "width_mm", "label": "Width of the band", "type": "number", "unit": "mm",
         "required": False},
    ],
    "bracelet": [
        {"key": "length_in", "label": "Length", "type": "number", "unit": "inches",
         "required": True},
        {"key": "width_mm", "label": "Width at the widest part", "type": "number", "unit": "mm",
         "required": False},
    ],
    "anklet": [
        {"key": "length_in", "label": "Length of one anklet", "type": "number", "unit": "inches",
         "required": True},
    ],
    "nose_pin": [
        {"key": "top_mm", "label": "Width of the top design", "type": "number", "unit": "mm",
         "required": True, "help": "Most nose pins are 2–8 mm"},
    ],
    "toe_ring": [
        {"key": "top_mm", "label": "Width of the top design", "type": "number", "unit": "mm",
         "required": True},
    ],
    "other": [
        {"key": "main_mm", "label": "Largest size of the piece", "type": "number", "unit": "mm",
         "required": True},
    ],
}


def bangle_inner_mm(size: str) -> float | None:
    """Indian bangle size "2.6" = 2 + 6/16 inch inner diameter."""
    try:
        whole, sixteenths = str(size).split(".")
        return round((int(whole) + int(sixteenths) / 16) * 25.4, 1)
    except (ValueError, AttributeError):
        return None


def _num(v) -> float | None:
    try:
        f = float(v)
    except (TypeError, ValueError):
        return None
    return f if f > 0 else None


# Earlier option keys -> standard lengths (answers saved before the switch).
_LENGTH_ALIASES = {"short": "princess", "medium": "matinee", "long": "opera"}


def clean_answers(kind: str, raw: dict | None) -> dict:
    """Keep only this kind's questions, with valid values (blank = dropped)."""
    out: dict = {}
    for q in SIZE_QUESTIONS.get(kind, []):
        v = (raw or {}).get(q["key"])
        if q["key"] == "length":
            v = _LENGTH_ALIASES.get(v, v)
        if v in (None, ""):
            continue
        if q["type"] == "choice":
            if str(v) in {o[0] for o in q["options"]}:
                out[q["key"]] = str(v)
        else:
            f = _num(v)
            if f is not None and f <= 2000:
                out[q["key"]] = f
    return out


def missing_required(kind: str, answers: dict) -> list[str]:
    return [
        q["label"] for q in SIZE_QUESTIONS.get(kind, [])
        if q["required"] and q["key"] not in (answers or {})
    ]


# ------------------------------------------------------------------ context
@dataclass
class PieceContext:
    name: str = ""
    category: str = ""
    finish: str | None = None
    stones: list[str] = field(default_factory=list)
    audience: list[str] = field(default_factory=list)
    occasions: list[str] = field(default_factory=list)
    styles: list[str] = field(default_factory=list)
    size_mm: float | None = None  # product.tryon_size_mm (generic fallback)
    description: str | None = None  # what the AI saw (owner-editable)
    kind: str | None = None  # owner/AI-confirmed kind; else inferred
    answers: dict = field(default_factory=dict)  # size-question answers


def context_for(
    product,
    description: str | None = None,
    kind: str | None = None,
    answers: dict | None = None,
) -> PieceContext:
    cat = getattr(product, "category", None)
    size = getattr(product, "tryon_size_mm", None)
    return PieceContext(
        name=product.name or "",
        category=getattr(cat, "name", "") or "",
        finish=getattr(product, "finish", None),
        stones=list(getattr(product, "stones", None) or []),
        audience=list(getattr(product, "audience", None) or []),
        occasions=list(getattr(product, "occasions", None) or []),
        styles=list(getattr(product, "styles", None) or []),
        size_mm=float(size) if size else None,
        description=description,
        kind=kind if kind in KINDS else None,
        answers=dict(answers or {}),
    )


def piece_kind(ctx: PieceContext) -> str:
    if ctx.kind in KINDS:
        return ctx.kind
    return infer_kind(ctx.name, ctx.category)


def main_mm(ctx: PieceContext) -> float | None:
    """The single measurement stamped on the dimension shot."""
    a, kind = ctx.answers, piece_kind(ctx)
    mm: float | None
    if kind == "necklace":
        mm = _num(a.get("pendant_mm"))
    elif kind == "earring":
        mm = _num(a.get("drop_mm"))
    elif kind == "bangle":
        mm = bangle_inner_mm(a["bangle_size"]) if a.get("bangle_size") else None
    elif kind in ("bracelet", "anklet"):
        inches = _num(a.get("length_in"))
        mm = round(inches * 25.4) if inches else None
    elif kind in ("ring", "nose_pin", "toe_ring"):
        mm = _num(a.get("top_mm"))
    else:
        mm = _num(a.get("main_mm"))
    return mm or ctx.size_mm


# -------------------------------------------------------------- the layers
_FIDELITY = (
    "Professional product photography of the EXACT piece of jewellery shown in "
    "the attached reference photo(s) — a re-photographing of the SAME physical "
    "item, not a new design. Reproduce it with 100% fidelity: identical shape, "
    "silhouette, carving and proportions; the same number, cut, size, colour "
    "and placement of every stone and bead; the same engraving, filigree, "
    "prongs, settings, clasp and chain links. Do NOT add, remove, resize, "
    "recolour or rearrange any detail, and do not invent parts hidden in the "
    "reference. Remove any hand, fingers, packaging or cloth that is only "
    "holding or behind the piece in the reference."
)

# finish -> (metal instruction, finish-specific things to avoid)
_FINISH: dict[str | None, tuple[str, str]] = {
    "silver": (
        "Metal: bright rhodium-white 925 sterling silver with crisp, cool "
        "reflections.",
        "gold or yellow tint, warm brassy colour, dull grey metal",
    ),
    "oxidised": (
        "Metal: oxidised (blackened, antique) 925 silver — dark recesses with "
        "softly worn lighter highlights on the raised parts, exactly as in the "
        "reference.",
        "bright polished chrome-like silver, removing the dark oxidisation, gold tint",
    ),
    "gold_tone": (
        "Finish: gold-plated — keep exactly the same shade and texture of gold "
        "as the reference (same matte, antique or polished look, same darker "
        "recesses).",
        "turning it silver, changing the gold shade, orange or brassy tint, "
        "over-shiny plastic look",
    ),
    "rose_gold_tone": (
        "Finish: rose-gold plated — the same soft pinkish gold as the reference.",
        "yellow gold, plain silver, copper-orange tint",
    ),
    "dual_tone": (
        "Finish: two-tone — keep exactly which parts are silver and which are "
        "gold-plated, as in the reference.",
        "making it all one colour, swapping which parts are gold and silver",
    ),
    None: (
        "Metal and finish: exactly the colour and finish of the reference.",
        "changing the metal colour",
    ),
}

_STONES: dict[str, str] = {
    "plain": "It is plain metal with NO stones — do not add any stones.",
    "zircon": "It has clear, sparkling zircon (CZ) stones.",
    "pearl": "It has pearls — keep their size, lustre and count.",
    "coloured": "It has coloured stones — keep each stone's exact colour.",
    "meenakari": "It has meenakari enamel work — keep the enamel colours and pattern exactly.",
}


def _stones_line(ctx: PieceContext) -> str:
    return " ".join(_STONES[s] for s in ctx.stones if s in _STONES)


def _size_line(ctx: PieceContext) -> str:
    """Real measurements from the owner's answers, phrased for this kind."""
    a, kind = ctx.answers, piece_kind(ctx)
    bits: list[str] = []
    if kind == "necklace" and _num(a.get("pendant_mm")):
        bits.append(f"the pendant is about {_num(a['pendant_mm']):g} mm tall")
    elif kind == "earring" and _num(a.get("drop_mm")):
        bits.append(f"each earring is about {_num(a['drop_mm']):g} mm long from top to bottom")
    elif kind == "bangle" and a.get("bangle_size"):
        mm = bangle_inner_mm(a["bangle_size"])
        bits.append(
            f"it is Indian bangle size {a['bangle_size']} (inner diameter about {mm:g} mm)"
        )
    elif kind in ("bracelet", "anklet") and _num(a.get("length_in")):
        bits.append(f"it is about {_num(a['length_in']):g} inches long")
    elif kind in ("ring", "nose_pin", "toe_ring") and _num(a.get("top_mm")):
        bits.append(f"the top design is about {_num(a['top_mm']):g} mm wide")
    elif _num(a.get("main_mm")):
        bits.append(f"it is about {_num(a['main_mm']):g} mm at its largest")
    if _num(a.get("width_mm")):
        bits.append(f"the band is about {_num(a['width_mm']):g} mm wide")
    if not bits and ctx.size_mm:
        bits.append(f"it is about {ctx.size_mm:g} mm across its main dimension")
    if not bits:
        return ""
    return " True size: " + "; ".join(bits) + " — render it at this real-world scale."


# --- packshot arrangement per kind
_ARRANGE = {
    "ring": "the ring standing upright at a slight three-quarter angle",
    "earring": "the pair of earrings side by side, slightly angled, both fully visible",
    "necklace": "the necklace laid flat and symmetrical with the chain arranged in a neat "
                "curve above the pendant",
    "bangle": "the bangle standing on its edge at a slight angle, showing its outer design",
    "bracelet": "the bracelet laid in a gentle curve, clasp closed",
    "anklet": "the anklet laid in a gentle open curve, any ghungroo bells visible",
    "nose_pin": "the nose pin lying at a slight angle so the top design faces the camera",
    "toe_ring": "the toe ring standing upright at a slight angle",
    "other": "the piece centred and fully visible",
}

# --- how it is worn (on-model shot)
_WEAR = {
    "ring": "worn on the ring finger of {hand}, close crop on the hand",
    "earring": "worn on the earlobe, model in three-quarter side profile with hair tucked "
               "behind the ear, crop from eye to shoulder",
    "bangle": "worn on the wrist of {hand}, relaxed pose, crop on forearm and hand",
    "bracelet": "worn on the wrist of {hand}, relaxed pose, crop on forearm and hand",
    "anklet": "worn on the ankle, bare feet resting on a soft surface, crop on lower leg and foot",
    "nose_pin": "worn on the side of the nostril, close beauty crop of nose, cheek and lips at "
                "a three-quarter angle",
    "toe_ring": "worn on the second toe of a bare, well-groomed foot, close crop",
    "other": "worn naturally in the correct position for this kind of jewellery",
}

_NECK = {
    "collar": "worn as a collar necklace (12–14 in) hugging the middle of the neck, crop from "
              "chin to collarbones",
    "choker": "worn as a choker (14–16 in) sitting snugly at the base of the neck, crop from "
              "chin to collarbones",
    "princess": "worn at princess length (17–19 in), resting on the collarbones, crop from "
                "chin to upper chest",
    "matinee": "worn at matinee length (20–24 in), falling to the upper chest just below the "
               "collarbones, crop from chin to mid-chest",
    "opera": "worn as a LONG opera-length necklace (28–34 in) — the chains fall well below the "
             "collarbones and the pendant hangs at or just below bust level; wider crop from "
             "chin to waist so the full length is visible",
    "rope": "worn as a very long rope-length necklace (35 in or more) — the chains fall past "
            "the bust towards the waist; wide crop from chin to hips so the full length is "
            "visible",
    None: "worn at its natural length exactly as its chain allows, crop to show the whole piece",
}


def _is_men_only(ctx: PieceContext) -> bool:
    return "men" in ctx.audience and not {"women", "girls"} & set(ctx.audience)


def _wear_line(ctx: PieceContext, kind: str) -> str:
    if kind == "necklace":
        return _NECK.get(ctx.answers.get("length"), _NECK[None])
    hand = (
        "a well-groomed man's hand with natural skin" if _is_men_only(ctx)
        else "an elegant hand with natural skin and a neat nude manicure"
    )
    return _WEAR.get(kind, _WEAR["other"]).format(hand=hand)


def _is_kids_only(ctx: PieceContext) -> bool:
    return "kids" in ctx.audience and not {"women", "men", "girls"} & set(ctx.audience)


def _gold_family(ctx: PieceContext) -> bool:
    return ctx.finish in ("gold_tone", "rose_gold_tone", "dual_tone")


def _outfit(ctx: PieceContext) -> str:
    occ = set(ctx.occasions)
    if ctx.finish == "oxidised":
        palette = "indigo, mustard or earthy handloom tones"
    elif _gold_family(ctx):
        palette = "deep maroon, bottle green or royal blue"
    else:
        palette = "emerald, navy, wine or black so the silver stands out"

    if _is_men_only(ctx):
        garment = (
            "a rich silk kurta" if occ & {"wedding", "festive"}
            else "a crisp plain shirt or cotton kurta"
        )
        return (f"Model: an adult Indian man wearing {garment} in {palette}; "
                "natural, well-groomed look.")

    who = (
        "a youthful adult Indian woman in her early twenties"
        if "girls" in ctx.audience and "women" not in ctx.audience
        else "an adult Indian woman"
    )
    if "wedding" in occ:
        garment, look = "a silk saree with zari border or a bridal lehenga", "bridal look with soft glam makeup"
    elif "festive" in occ or {"traditional", "spiritual"} & set(ctx.styles):
        garment, look = "a festive silk saree or anarkali", "elegant festive look"
    elif "party" in occ:
        garment, look = "a chic evening outfit", "polished evening look"
    elif "office" in occ:
        garment, look = "an elegant solid-colour kurta or blouse", "minimal, professional makeup"
    else:
        garment, look = "a simple soft-toned top or cotton kurta", "fresh, natural makeup"
    return (f"Model: {who} wearing {garment} in {palette}; {look}; "
            "natural realistic skin texture.")


def _mood(ctx: PieceContext) -> str:
    occ, sty = set(ctx.occasions), set(ctx.styles)
    if ctx.finish == "oxidised":
        return ("on indigo handloom cotton or weathered wood with a little jute, soft "
                "daylight, earthy boho mood")
    if _gold_family(ctx) or occ & {"wedding", "festive"} or sty & {"traditional", "spiritual"}:
        return ("on rich deep-maroon or bottle-green silk with soft folds, a few out-of-focus "
                "marigold petals and a small brass diya far in the background, warm golden light")
    if "party" in occ or "statement" in sty:
        return "on dark velvet with subtle out-of-focus sparkle, moody evening light"
    return ("on soft ivory linen or blush satin beside a smooth pebble or small ceramic dish, "
            "airy daylight, clean minimal mood")


def _scene(ctx: PieceContext, shot: str) -> str:
    kind = piece_kind(ctx)
    if shot == "white":
        return (
            f"Scene: seamless pure-white (#FFFFFF) studio background, {_ARRANGE[kind]}, "
            "soft natural contact shadow and a faint reflection beneath, bright even "
            "shadowless lighting, straight-on hero angle, clean e-commerce catalogue packshot."
        )
    if shot == "lifestyle":
        return (
            f"Scene: the piece styled {_mood(ctx)}, shallow depth of field; the "
            "jewellery is the tack-sharp hero and clearly the focal point, nothing covers it."
        )
    if shot == "on_model":
        if _is_kids_only(ctx):
            # Never generate images of real-looking children.
            return (
                "Scene: a cheerful styled flat-lay for a kids' piece — the jewellery on a "
                "soft pastel cotton cloth with a few small playful props (wooden toy, "
                "paper star) kept out of focus; no people, no hands."
            )
        return (
            f"Scene: the piece {_wear_line(ctx, kind)}. {_outfit(ctx)} Soft natural "
            "light, shallow depth of field, jewellery tack-sharp and the hero of the "
            "frame; face (if visible) and background softly blurred. Elegant, realistic "
            "beauty photograph; the piece is shown at true real-life size on the body."
        )
    if shot == "macro":
        return (
            "Scene: extreme macro close-up of the most detailed part of the piece — "
            "texture, carving, engraving, stone facets and settings — soft dramatic side "
            "lighting that brings out the relief, very shallow depth of field, softly "
            "graded dark charcoal background."
        )
    if shot == "dimension":
        return (
            "Scene: clean pure-white background, top-down flat-lay of the piece centred "
            "with generous empty margin around it, even lighting. No ruler, no numbers, "
            "no text — a measurement label is added afterwards."
        )
    return "Scene: clean pure-white studio background, piece centred."


def build_prompt(
    ctx: PieceContext,
    shot: str,
    *,
    extra: str | None = None,
    feedback: str | None = None,
) -> str:
    metal, avoid_finish = _FINISH.get(ctx.finish, _FINISH[None])
    parts = [_FIDELITY]
    if ctx.description:
        parts.append(f"The piece: {ctx.description.strip()}")
    elif ctx.name:
        parts.append(f"The piece is a {ctx.name.strip()}.")
    parts.append(metal)
    stones = _stones_line(ctx)
    if stones:
        parts.append(stones)
    parts.append(_scene(ctx, shot) + _size_line(ctx))
    parts.append(
        "Crisp, high-resolution, photorealistic; ~100mm macro-lens quality; realistic "
        "metal reflections and stone sparkle; accurate white balance."
    )
    parts.append(
        f"Avoid: changing the design, extra or missing stones or beads, {avoid_finish}, "
        "duplicated jewellery, props covering the piece, text, logos, watermarks, "
        "warping, distortion, blur."
    )
    if extra and extra.strip():
        parts.append(f"Owner's note: {extra.strip()}")
    if feedback and feedback.strip():
        parts.append(
            "REVIEWER CORRECTION (highest priority) — fix exactly this while keeping the "
            f"design identical: {feedback.strip()}"
        )
    return " ".join(parts)


def shots_for(ctx: PieceContext) -> list[str]:
    """Which shots to generate. The dimension shot is only useful with a real
    size (we stamp the true mm on it), so skip it otherwise — saves money."""
    keys = list(SHOTS)
    if not main_mm(ctx):
        keys.remove("dimension")
    return keys


# ------------------------------------------------------- describe step prompt
def describe_prompt(ctx: PieceContext) -> str:
    hint = f'The owner calls it "{ctx.name}"' + (
        f" (category: {ctx.category})" if ctx.category else ""
    )
    return (
        "You are preparing a product photoshoot for a jewellery shop. Look carefully "
        f"at the reference photo(s). {hint}. Return JSON with three keys:\n"
        '"kind": exactly one of ' + ", ".join(KINDS) + " — the type of jewellery "
        "(a mangalsutra or pendant counts as necklace).\n"
        '"description": a factual inventory of the piece for the photographer, max 90 '
        "words: what it is; main motif(s) and figures; every stone and bead with colour, "
        "shape and approximate count and where they sit; chain type and number of "
        "strands; clasp if visible; metal colour and finish (polished / matte / antique "
        "/ oxidised). Describe only the jewellery, not the hand or background. Do not "
        "guess hidden parts.\n"
        '"hint": "OK" if the photos are enough to recreate the piece faithfully, '
        "otherwise one short sentence naming the extra angle or fix needed (e.g. "
        '"Add a photo of the back", "The photo is blurry — retake in daylight").'
    )
