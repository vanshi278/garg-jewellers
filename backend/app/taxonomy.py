"""Product attribute taxonomy (the storefront's filter facets).

Single source of truth on the backend: admin writes are validated against these
keys, and the catalogue filters accept only these keys.

KEEP IN SYNC with frontend/src/lib/taxonomy.ts (labels live there too, so the
header mega-menu renders instantly without waiting on the API).
"""
from __future__ import annotations

# Finish / colour tone — exactly one per product.
FINISHES: tuple[str, ...] = ("silver", "oxidised", "gold_tone", "rose_gold_tone", "dual_tone")

# Multi-valued facets: a product may carry any subset of each.
MULTI_FACETS: dict[str, tuple[str, ...]] = {
    "audience": ("women", "men", "girls", "kids"),
    "occasions": ("everyday", "office", "party", "wedding", "festive"),
    "styles": (
        "minimal",
        "statement",
        "traditional",
        "spiritual",
        "evil_eye",
        "nature",
        "hearts",
        "personalised",
    ),
    "stones": ("plain", "zircon", "pearl", "coloured", "meenakari"),
    "gift_for": ("partner", "mother", "sister", "friend", "him", "kids"),
}


def clean_multi(facet: str, values: list[str] | None) -> list[str]:
    """Validate + de-duplicate a multi-facet list, keeping taxonomy order.

    Raises ValueError on an unknown key so bad admin input is a 422, not
    silently-unfilterable data.
    """
    allowed = MULTI_FACETS[facet]
    given = set(values or [])
    unknown = given - set(allowed)
    if unknown:
        raise ValueError(f"Unknown {facet} value(s): {', '.join(sorted(unknown))}")
    return [v for v in allowed if v in given]


def clean_finish(value: str | None) -> str | None:
    if value is None or value == "":
        return None
    if value not in FINISHES:
        raise ValueError(f"Unknown finish: {value}")
    return value
