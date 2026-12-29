"""Per-product prompts for the AI photoshoot.

Each shot's prompt is assembled from layers, all driven by the product's own
data (so a gold-finish temple mangalsutra and a plain silver band each get the
right instructions):

  0. main photo   — the white packshot is made first; once the owner approves
                    it, every other shot is made FROM it, so the set matches
  1. fidelity     — re-photograph the SAME item, never redesign it; clean off
                    dust and marks; same back and sides in every photo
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
MAIN_SHOT = "white"  # made first; the rest of the set copies the piece from it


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
        {"key": "top_mm", "label": "Width of the design, measured along the finger",
         "type": "number", "unit": "mm", "required": True,
         "help": "How much of the finger's length it covers. A thin band is 2–4 mm, "
                 "a big statement ring 15–25 mm"},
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
        {"key": "top_mm", "label": "Width of the design, measured along the toe",
         "type": "number", "unit": "mm", "required": True},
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


# How the measurement can be drawn: "height"/"width" = arrow along the piece's
# own edges, "inner" = arrow across the hole. Other kinds get words only: a
# chain's length or a pendant inside a whole necklace can't be measured off the
# picture, and a wrong arrow is worse than none.
_DIM_AXIS = {"ring": "height", "toe_ring": "height", "earring": "height",
             "nose_pin": "width", "bangle": "inner"}
# Kinds whose main photo isn't taken from the angle the arrow needs.
_DIM_OWN_SHOT = {"ring", "toe_ring", "nose_pin", "bangle"}

# Plain hyphens: the font drawn on photos has no en dash.
_LENGTH_IN = {"collar": "12-14 in", "choker": "14-16 in", "princess": "17-19 in",
              "matinee": "20-24 in", "opera": "28-34 in", "rope": "35 in or longer"}


def dimension_spec(ctx: PieceContext) -> tuple[str, str | None] | None:
    """(words, axis) for the dimension photo; axis None = words only.
    None = nothing to show."""
    a, kind = ctx.answers, piece_kind(ctx)
    if kind == "necklace":
        words = []
        if _num(a.get("pendant_mm")):
            words.append(f"Pendant {_num(a['pendant_mm']):g} mm")
        if a.get("length") in _LENGTH_IN:
            words.append(f"Length {_LENGTH_IN[a['length']]}")
        return (" · ".join(words), None) if words else None
    if kind in ("bracelet", "anklet") and _num(a.get("length_in")):
        return f"Length {_num(a['length_in']):g} in", None
    if kind == "bangle" and a.get("bangle_size"):
        mm = bangle_inner_mm(a["bangle_size"])
        return (f"Size {a['bangle_size']} · {mm:g} mm inside", "inner") if mm else None
    answered = {"ring": "top_mm", "toe_ring": "top_mm", "nose_pin": "top_mm",
                "earring": "drop_mm"}.get(kind)
    if answered and _num(a.get(answered)):
        return f"{_num(a[answered]):g} mm", _DIM_AXIS[kind]
    mm = main_mm(ctx)
    return (f"{mm:g} mm", None) if mm else None


def max_dim_ratio(ctx: PieceContext) -> float | None:
    """Tallest height/width a correctly angled ring can have. A ring standing up
    shows its whole height, which is not the width the owner measured."""
    if piece_kind(ctx) not in ("ring", "toe_ring"):
        return None
    mm = _num(ctx.answers.get("top_mm")) or 0
    return max(0.65, 1.6 * mm / 20)  # a ring is roughly 20 mm across


def is_free(ctx: PieceContext, shot: str) -> bool:
    """The dimension photo can reuse the main photo (no AI call) unless this
    kind has to be photographed from a special angle."""
    return shot == "dimension" and piece_kind(ctx) not in _DIM_OWN_SHOT


# -------------------------------------------------------------- the layers
_FIDELITY = (
    "Professional product photography of the EXACT piece of jewellery shown in "
    "the attached reference photo(s) — a re-photographing of the SAME physical "
    "item, not a new design. Reproduce the design with 100% fidelity: identical shape, "
    "silhouette, carving and proportions; the same number, cut, size, colour "
    "and placement of every stone and bead; the same engraving, filigree, "
    "prongs, settings, clasp and chain links. Do NOT add, remove, resize, "
    "recolour or rearrange any detail. Remove any hand, fingers, packaging or "
    "cloth that is only holding or behind the piece in the reference."
)

_CLEAN = (
    "The references are quick phone photos, so do NOT copy their faults: dust, lint, "
    "fingerprints, smudges, scratches, debris, stray marks, blur, glare and colour cast "
    "are not part of the design. Show the same piece freshly cleaned, with crisp edges, "
    "evenly finished metal and clear stones — clean it, never redesign it."
)

# The same construction must show in every photo of the set, even where only a
# little of it is visible.
_BUILD = {
    "ring": "the band keeps the same number of separate strands, the same thickness, gaps "
            "and joins all the way round, including the part seen through or behind the "
            "front; never merge, split, add or drop a strand",
    "toe_ring": "the band keeps the same number of strands, thickness and opening all the "
                "way round, including the part seen behind the front",
    "earring": "both earrings are identical, with the same hook, post or back as the reference",
    "necklace": "the same chain type, number of strands, links, bail and clasp along the "
                "whole length, on both sides",
    "bangle": "the same profile, thickness, edge and pattern all the way round, inside and out",
    "bracelet": "the same links, strands and clasp along the whole length",
    "anklet": "the same links, bells and clasp along the whole length",
    "nose_pin": "the same stem or wire shape as the reference",
    "other": "the same construction on every side",
}


def _build_line(kind: str) -> str:
    return (
        "This is one photo of a matching set of the same single piece, so its front, sides, "
        f"back and inside must be built identically in all of them: {_BUILD[kind]}. "
        "If the references do not show some part, keep that part plain and simple and turn "
        "the piece so it is not visible; never invent decoration for it."
    )


_FROM_MAIN = (
    "The image marked MAIN PHOTO is the approved photo of this piece. Copy the piece from it "
    "exactly — same construction, stones, metal colour and finish, also on the back and "
    "sides — and change only the scene, camera angle and lighting described below. Use the "
    "reference photos to check fine details."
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
    elif kind in ("ring", "toe_ring") and _num(a.get("top_mm")):
        on = "finger" if kind == "ring" else "toe"
        bits.append(f"the design covers about {_num(a['top_mm']):g} mm of the {on}'s length")
    elif kind == "nose_pin" and _num(a.get("top_mm")):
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
    "ring": "the ring standing upright at a slight three-quarter angle, front design towards "
            "the camera",
    "earring": "the pair of earrings side by side, upright and level, facing the camera "
               "straight on, both fully visible from top to bottom",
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
    "ring": "worn on the ring finger of {hand}, the hand raised and relaxed in front of the "
            "upper body, closest to the camera; frame from chin to waist so the outfit is "
            "clearly seen behind the hand",
    "earring": "worn on the earlobe, model in three-quarter side profile with hair tucked "
               "behind the ear; frame from the top of the head to the chest so the neckline "
               "and shoulders of the outfit are clearly seen",
    "bangle": "worn on the wrist of {hand}, the arm relaxed in front of the upper body; frame "
              "from chin to waist so the outfit is clearly seen",
    "bracelet": "worn on the wrist of {hand}, the arm relaxed in front of the upper body; "
                "frame from chin to waist so the outfit is clearly seen",
    "anklet": "worn on the ankle, seated naturally with bare feet on a clean light floor; frame "
              "from the calf down with the hem of the outfit covering the leg above the ankle",
    "nose_pin": "worn on the side of the nostril, three-quarter angle portrait; frame from the "
                "forehead to the shoulders so the neckline of the outfit is seen",
    "toe_ring": "worn on the second toe of a bare, well-groomed foot on a clean light floor; the "
                "hem of the outfit falls at the ankle",
    "other": "worn naturally in the correct position for this kind of jewellery, with the "
             "outfit clearly seen",
}

_NECK = {
    "collar": "worn as a collar necklace (12–14 in) hugging the middle of the neck, frame from "
              "chin to mid-chest",
    "choker": "worn as a choker (14–16 in) sitting snugly at the base of the neck, frame from "
              "chin to mid-chest",
    "princess": "worn at princess length (17–19 in), resting on the collarbones, frame from "
                "chin to mid-chest",
    "matinee": "worn at matinee length (20–24 in), falling to the upper chest just below the "
               "collarbones, over the outfit, frame from chin to waist",
    "opera": "worn as a LONG opera-length necklace (28–34 in) over the outfit — the chains fall "
             "well below the collarbones and the pendant hangs at or just below bust level; "
             "wider frame from chin to waist so the full length is visible",
    "rope": "worn as a very long rope-length necklace (35 in or more) over the outfit — the "
            "chains fall past the bust towards the waist; wide frame from chin to hips so the "
            "full length is visible",
    None: "worn at its natural length exactly as its chain allows, frame from chin to waist",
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
        palette = "off-white, indigo or earthy handloom tones"
    elif _gold_family(ctx):
        palette = "ivory, cream or soft maroon"
    else:
        palette = "soft ivory, beige, dusty rose or pale grey"

    if _is_men_only(ctx):
        who = "an adult Indian man"
        garment = (
            "a full-sleeved silk kurta with a buttoned collar" if occ & {"wedding", "festive"}
            else "a well-fitted full-sleeved shirt or cotton kurta"
        )
        look = "neat, well-groomed look"
    else:
        who = (
            "a youthful adult Indian woman in her early twenties"
            if "girls" in ctx.audience and "women" not in ctx.audience
            else "an adult Indian woman"
        )
        if "wedding" in occ:
            garment, look = ("a silk saree with a full blouse, neatly pleated",
                             "bridal look with soft glam makeup")
        elif "festive" in occ or {"traditional", "spiritual"} & set(ctx.styles):
            garment, look = "a festive silk saree with blouse, or an anarkali", "elegant festive look"
        elif "party" in occ:
            garment, look = "an elegant long-sleeved evening dress", "polished evening look"
        elif "office" in occ:
            garment, look = "a tailored shirt or elegant plain kurta", "minimal, professional makeup"
        else:
            garment, look = "a neat cotton kurta or soft knit top with sleeves", "fresh, natural makeup"
    return (
        f"Model: {who}, properly and modestly dressed in a complete, well-fitted outfit — "
        f"{garment} in {palette}; sleeves, neckline and fabric look real, tidy and ironed; "
        f"{look}; natural realistic skin, correct hands with five fingers. "
        "Setting: a real, tidy, softly blurred light interior with cream walls and window "
        "light. Do NOT use a plain coloured cloth, curtain or solid-colour backdrop, and never "
        "show a hand or body part without the clothing around it."
    )


def _mood(ctx: PieceContext) -> str:
    occ, sty = set(ctx.occasions), set(ctx.styles)
    if ctx.finish == "oxidised":
        return ("on indigo handloom cotton or weathered wood with a little jute, soft "
                "daylight, earthy boho mood")
    if _gold_family(ctx) or occ & {"wedding", "festive"} or sty & {"traditional", "spiritual"}:
        return ("on rich deep-maroon silk with soft folds, a few out-of-focus "
                "marigold petals and a small brass diya far in the background, warm golden light")
    if "party" in occ or "statement" in sty:
        return "on dark velvet with subtle out-of-focus sparkle, moody evening light"
    return ("on soft ivory linen or blush satin beside a smooth pebble or small ceramic dish, "
            "airy daylight, clean minimal mood")


# --- the exact view the measuring arrow needs
_LEVEL_BAND = (
    "the {w} lying flat with the camera exactly level with it, looking straight at the middle "
    "of the front design: it appears as one horizontal band, its opening is not visible and "
    "the back is completely hidden behind the front; no tilt, not standing up"
)
_FLAT = {
    **{k: "the piece facing the camera straight on, level, no tilt" for k in KINDS},
    "ring": _LEVEL_BAND.format(w="ring"),
    "toe_ring": _LEVEL_BAND.format(w="toe ring"),
    "nose_pin": "the top design of the nose pin facing the camera straight on, the stem hidden "
                "behind it",
    "bangle": "one bangle lying flat, camera directly above it, so it appears as a perfect "
              "circle with its empty centre visible; no tilt",
}


def _scene(ctx: PieceContext, shot: str) -> str:
    kind = piece_kind(ctx)
    if shot == "white":
        return (
            f"Scene: seamless pure-white (#FFFFFF) studio background, {_ARRANGE[kind]}, "
            "soft natural contact shadow and a faint reflection beneath, bright even "
            "shadowless lighting, clean e-commerce catalogue packshot. The piece fills about "
            "two thirds of the frame."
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
            "frame; face (if visible) and background softly blurred. Tasteful, realistic "
            "beauty photograph; the piece is shown at true real-life size on the body."
        )
    if shot == "macro":
        return (
            "Scene: extreme macro close-up of the front of the piece, its most detailed part — "
            "texture, carving, engraving, stone facets and settings — soft dramatic side "
            "lighting that brings out the relief, very shallow depth of field, softly "
            "graded dark charcoal background."
        )
    if shot == "dimension":
        return (
            f"Scene: technical catalogue view on a pure-white (#FFFFFF) background, {_FLAT[kind]}. "
            "The whole piece is visible, centred, with empty margin around it; flat even "
            "light, NO shadow, NO reflection. No ruler, no arrows, no numbers, no text — the "
            "measurement is added afterwards."
        )
    return "Scene: clean pure-white studio background, piece centred."


def build_prompt(
    ctx: PieceContext,
    shot: str,
    *,
    extra: str | None = None,
    feedback: str | None = None,
    from_main: bool = False,
) -> str:
    """from_main: the approved main photo is attached and must be copied."""
    metal, avoid_finish = _FINISH.get(ctx.finish, _FINISH[None])
    parts = [_FIDELITY, _CLEAN, _build_line(piece_kind(ctx))]
    if from_main:
        parts.append(_FROM_MAIN)
    if ctx.description:
        parts.append(f"The piece: {ctx.description.strip()}")
    elif ctx.name:
        parts.append(f"The piece is a {ctx.name.strip()}.")
    parts.append(metal)
    if ctx.finish:
        parts.append(
            "This finish was chosen by the owner: follow it even if the name, the description "
            "or the room light in the photos suggests another colour."
        )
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
        "a different back or band from the rest of the set, dust, scratches, fingerprints, "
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
    """Which shots this piece can have. No dimension photo without a real size."""
    return [k for k in SHOTS if k != "dimension" or dimension_spec(ctx)]


def ai_count(ctx: PieceContext, shots: list[str]) -> int:
    """How many of these need a paid AI image."""
    return sum(not is_free(ctx, k) for k in shots)


# ------------------------------------------------------- describe step prompt
SEEN_FINISHES = ("silver", "oxidised", "gold_tone", "rose_gold_tone", "dual_tone")


def describe_prompt(ctx: PieceContext) -> str:
    hint = f'The owner calls it "{ctx.name}"' + (
        f" (category: {ctx.category})" if ctx.category else ""
    )
    return (
        "You are preparing a product photoshoot for a jewellery shop. Look carefully "
        f"at the reference photo(s). {hint}. Return JSON with four keys:\n"
        '"kind": exactly one of ' + ", ".join(KINDS) + " — the type of jewellery "
        "(a mangalsutra or pendant counts as necklace).\n"
        '"description": a factual inventory of the piece for the photographer, max 120 '
        "words: what it is; main motif(s) and figures; every stone and bead with colour, "
        "shape and approximate count and where they sit; chain type and number of "
        "strands; clasp if visible; how the sides, back and inside are built, as far as any photo "
        "shows them (for a ring: how many separate strands the band has and whether they stay "
        "separate all the way round); metal colour and finish (polished / matte / antique "
        "/ oxidised). Describe only the jewellery, not the hand or background, and leave out "
        "dust, scratches and dirt. Do not guess hidden parts.\n"
        '"finish": the metal colour you actually see, exactly one of ' + ", ".join(SEEN_FINISHES)
        + ". Allow for warm or cool room light.\n"
        '"hint": "OK" if the photos are enough to recreate the piece faithfully, '
        "otherwise one short sentence naming the extra angle or fix needed (e.g. "
        '"Add a photo of the back of the band", "The photo is blurry — retake in daylight").'
    )
