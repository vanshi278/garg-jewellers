"""Owner/admin schemas for catalogue and order management."""
from __future__ import annotations

from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.models.order import OrderStatus
from app.schemas.catalogue import ProductCard, ProductDetail
from app.taxonomy import MULTI_FACETS, clean_finish, clean_multi


class _FacetFields(BaseModel):
    """Filter facets shared by create + update. None means 'not provided'
    (matters for PATCH, which only applies fields that were sent)."""
    finish: str | None = None
    audience: list[str] | None = None
    occasions: list[str] | None = None
    styles: list[str] | None = None
    stones: list[str] | None = None
    gift_for: list[str] | None = None
    is_bestseller: bool | None = None

    @field_validator("finish")
    @classmethod
    def _finish(cls, v):
        return clean_finish(v)

    @field_validator(*MULTI_FACETS.keys())
    @classmethod
    def _multi(cls, v, info):
        return None if v is None else clean_multi(info.field_name, v)


# Prices are Numeric(10, 2); anything larger would be a database error.
MAX_PRICE = 100_000_000


# ---- Categories ----
class CategoryCreate(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    slug: str = Field(min_length=1, max_length=140)
    parent_id: int | None = None
    image_url: str | None = None
    sort_order: int = 0


# ---- Variants ----
class VariantCreate(BaseModel):
    label: str = Field(default="One size", max_length=80)
    # Blank => a unique code is generated.
    sku: str | None = Field(default=None, max_length=64)
    weight_grams: Decimal | None = Field(default=None, ge=0, lt=10_000)
    price: Decimal = Field(gt=0, lt=MAX_PRICE)
    stock_qty: int = Field(ge=0, default=0)


class VariantUpdate(BaseModel):
    label: str | None = None
    price: Decimal | None = Field(default=None, gt=0, lt=MAX_PRICE)
    stock_qty: int | None = Field(default=None, ge=0)


# ---- Products ----
class ProductCreate(_FacetFields):
    category_id: int
    name: str = Field(min_length=1, max_length=200)
    # Web address (/product/<slug>). Blank => made from the name.
    slug: str | None = Field(default=None, max_length=220)
    description: str | None = None
    images: list[str] = []
    base_price: Decimal = Field(gt=0, lt=MAX_PRICE)
    tryon_size_mm: Decimal | None = Field(default=None, gt=0, le=500)
    variants: list[VariantCreate] = []


class ProductUpdate(_FacetFields):
    name: str | None = Field(default=None, min_length=1, max_length=200)
    description: str | None = Field(default=None, max_length=5000)
    category_id: int | None = None
    images: list[str] | None = None
    base_price: Decimal | None = Field(default=None, gt=0, lt=MAX_PRICE)
    tryon_size_mm: Decimal | None = Field(default=None, gt=0, le=500)
    is_active: bool | None = None


class AdminProductRow(ProductCard):
    """Owner's list: includes products hidden from the shop."""
    is_active: bool
    description: str | None = None


class AdminProductDetail(ProductDetail):
    is_active: bool
    hidden_images: list[str] = []

    @field_validator("hidden_images", mode="before")
    @classmethod
    def _no_null(cls, v):
        return v or []


class PhotosUpdate(BaseModel):
    """Every photo of the product, split into shown (first = cover) and hidden."""
    shown: list[str]
    hidden: list[str] = []


class WriteDescription(BaseModel):
    notes: str | None = Field(default=None, max_length=3000)


class WrittenDescription(BaseModel):
    description: str


# ---- Orders (admin view) ----
class AdminOrderRow(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    number: str
    status: OrderStatus
    total: Decimal
    ship_name: str
    ship_city: str
    created_at: datetime


class OrderStatusUpdate(BaseModel):
    status: OrderStatus


# ---- Dashboard ----
class DashboardStats(BaseModel):
    total_products: int
    active_products: int
    low_stock_variants: int   # stock <= 2
    orders_pending: int
    orders_paid: int
    revenue_paid: Decimal
    unread_messages: int
