"""Request/response schemas for the catalogue."""
from __future__ import annotations

from decimal import Decimal

from pydantic import BaseModel, ConfigDict, field_validator


class _ORMModel(BaseModel):
    model_config = ConfigDict(from_attributes=True)


_LIST_FACETS = ("audience", "occasions", "styles", "stones", "gift_for")


# ---- Category ----
class CategoryOut(_ORMModel):
    id: int
    name: str
    slug: str
    parent_id: int | None = None
    image_url: str | None = None
    sort_order: int = 0


# ---- Variant ----
class VariantOut(_ORMModel):
    id: int
    label: str
    sku: str
    weight_grams: Decimal | None = None
    price: Decimal
    stock_qty: int


# ---- Product ----
class ProductCard(_ORMModel):
    """Trimmed shape for listing grids."""
    id: int
    name: str
    slug: str
    metal: str
    base_price: Decimal
    images: list[str] = []
    in_stock: bool
    tryon_size_mm: Decimal | None = None
    finish: str | None = None
    is_bestseller: bool = False

    @field_validator("is_bestseller", mode="before")
    @classmethod
    def _none_false(cls, v):
        return bool(v)


class ProductDetail(ProductCard):
    """Full product with variants for the detail page."""
    description: str | None = None
    category: CategoryOut
    variants: list[VariantOut] = []
    audience: list[str] = []
    occasions: list[str] = []
    styles: list[str] = []
    stones: list[str] = []
    gift_for: list[str] = []

    @field_validator(*_LIST_FACETS, mode="before")
    @classmethod
    def _none_empty(cls, v):
        # Rows created before the facets migration may hold NULL.
        return v or []


class ProductList(BaseModel):
    items: list[ProductCard]
    total: int
    page: int
    page_size: int
    # facet -> option key -> number of matching pieces, counted within the
    # current category/search scope (ignoring the other facet filters), so the
    # UI can hide options that would lead to an empty page.
    facets: dict[str, dict[str, int]] = {}
