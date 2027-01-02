"""Owner console API. The whole router is gated to role=owner by a single
router-level dependency (architecture §4, §10)."""
from __future__ import annotations

import re
from decimal import Decimal
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, selectinload

from app.core.deps import require_owner
from app.database import get_db
from app.models.catalogue import Category, Product, ProductVariant
from app.models.contact import ContactMessage
from app.models.order import Order, OrderStatus
from app.schemas.admin import (
    AdminOrderRow,
    AdminProductDetail,
    AdminProductRow,
    CategoryCreate,
    DashboardStats,
    OrderStatusUpdate,
    PhotosUpdate,
    ProductCreate,
    ProductUpdate,
    VariantCreate,
    VariantUpdate,
)
from app.schemas.catalogue import CategoryOut, VariantOut
from app.schemas.contact import ContactOut
from app.taxonomy import MULTI_FACETS

# Every route here requires an authenticated owner.
router = APIRouter(prefix="/api/admin", tags=["admin"], dependencies=[Depends(require_owner)])


# ---- Dashboard ----
@router.get("/dashboard", response_model=DashboardStats)
def dashboard(db: Session = Depends(get_db)):
    total_products = db.scalar(select(func.count()).select_from(Product)) or 0
    active_products = (
        db.scalar(select(func.count()).select_from(Product).where(Product.is_active.is_(True))) or 0
    )
    low_stock = (
        db.scalar(select(func.count()).select_from(ProductVariant).where(ProductVariant.stock_qty <= 2))
        or 0
    )
    pending = (
        db.scalar(select(func.count()).select_from(Order).where(Order.status == OrderStatus.pending_payment))
        or 0
    )
    paid = db.scalar(select(func.count()).select_from(Order).where(Order.status == OrderStatus.paid)) or 0
    revenue = (
        db.scalar(select(func.coalesce(func.sum(Order.total), 0)).where(Order.status == OrderStatus.paid))
        or Decimal("0")
    )
    unread = (
        db.scalar(select(func.count()).select_from(ContactMessage).where(ContactMessage.is_read.is_(False)))
        or 0
    )
    return DashboardStats(
        total_products=total_products,
        active_products=active_products,
        low_stock_variants=low_stock,
        orders_pending=pending,
        orders_paid=paid,
        revenue_paid=Decimal(revenue),
        unread_messages=unread,
    )


# ---- Categories ----
@router.post("/categories", response_model=CategoryOut, status_code=201)
def create_category(body: CategoryCreate, db: Session = Depends(get_db)):
    if db.scalar(select(Category).where(Category.slug == body.slug)):
        raise HTTPException(status_code=409, detail="Slug already exists")
    cat = Category(**body.model_dump())
    db.add(cat)
    db.commit()
    db.refresh(cat)
    return cat


@router.delete("/categories/{category_id}", status_code=200)
def delete_category(category_id: int, db: Session = Depends(get_db)):
    cat = db.get(Category, category_id)
    if cat is None:
        raise HTTPException(status_code=404, detail="Category not found")
    count = db.scalar(
        select(func.count()).select_from(Product).where(Product.category_id == category_id)
    ) or 0
    if count > 0:
        raise HTTPException(
            status_code=409,
            detail=f"Can't delete — {count} product(s) still use this category. Move or remove them first.",
        )
    db.delete(cat)
    db.commit()
    return {"ok": True}


# ---- Products ----
_NEVER_EMPTY = {"name", "category_id", "base_price", "images", "is_bestseller", "is_active"}


def _slugify(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")[:200].strip("-")


def _slug_for(db: Session, body: ProductCreate) -> str:
    """The web address to use. One the owner typed must be free; one made from
    the name gets -2, -3… so two products can share a name."""
    taken = lambda s: db.scalar(select(Product.id).where(Product.slug == s)) is not None
    typed = _slugify(body.slug or "")
    if typed:
        if taken(typed):
            raise HTTPException(
                status_code=409,
                detail=f"The web address '{typed}' is already used by another product. "
                "Change it, or leave it blank to get one automatically.",
            )
        return typed
    base = _slugify(body.name) or "product"  # e.g. a name written in Hindi
    slug, n = base, 2
    while taken(slug):
        slug, n = f"{base}-{n}", n + 1
    return slug


def _sku_for(db: Session, raw: str | None) -> str:
    sku = (raw or "").strip()
    if not sku:
        return f"GJ-{uuid4().hex[:8].upper()}"
    owner = db.scalar(
        select(Product.name).join(ProductVariant).where(ProductVariant.sku == sku)
    )
    if owner is not None:
        raise HTTPException(
            status_code=409,
            detail=f"SKU '{sku}' is already used by '{owner}'. "
            "Use a different one, or leave it blank to get one automatically.",
        )
    return sku


def _commit_unique(db: Session) -> None:
    """Commit, turning a lost race for a slug/SKU into a readable error."""
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="That SKU or web address was just taken. Please try again.",
        )


@router.post("/products", response_model=AdminProductDetail, status_code=201)
def create_product(body: ProductCreate, db: Session = Depends(get_db)):
    if db.get(Category, body.category_id) is None:
        raise HTTPException(status_code=400, detail="Category not found")
    slug = _slug_for(db, body)
    variants = [
        ProductVariant(**{**v.model_dump(), "sku": _sku_for(db, v.sku)}) for v in body.variants
    ]
    skus = [v.sku for v in variants]
    if len(set(skus)) != len(skus):
        raise HTTPException(status_code=409, detail="Two sizes have the same SKU")

    product = Product(
        category_id=body.category_id,
        name=body.name,
        slug=slug,
        description=body.description,
        images=body.images,
        base_price=body.base_price,
        tryon_size_mm=body.tryon_size_mm,
        # Facets: silver is the natural default finish for a 925 store.
        finish=body.finish or "silver",
        audience=body.audience or [],
        occasions=body.occasions or [],
        styles=body.styles or [],
        stones=body.stones or [],
        gift_for=body.gift_for or [],
        is_bestseller=bool(body.is_bestseller),
        variants=variants,
    )
    db.add(product)
    _commit_unique(db)
    # Reload with relationships for the response.
    return _detail(db, product.id)


def _detail(db: Session, product_id: int) -> Product:
    product = db.scalar(
        select(Product)
        .where(Product.id == product_id)
        .options(selectinload(Product.variants), selectinload(Product.category))
    )
    if product is None:
        raise HTTPException(status_code=404, detail="Product not found")
    return product


@router.get("/products", response_model=list[AdminProductRow])
def list_all_products(db: Session = Depends(get_db)):
    """Everything, newest first, including products hidden from the shop."""
    return db.scalars(
        select(Product).options(selectinload(Product.variants)).order_by(Product.created_at.desc())
    ).all()


@router.get("/products/{product_id}", response_model=AdminProductDetail)
def get_product(product_id: int, db: Session = Depends(get_db)):
    return _detail(db, product_id)


@router.patch("/products/{product_id}", response_model=AdminProductDetail)
def update_product(product_id: int, body: ProductUpdate, db: Session = Depends(get_db)):
    product = _detail(db, product_id)
    changes = body.model_dump(exclude_unset=True)
    if changes.get("category_id") and db.get(Category, changes["category_id"]) is None:
        raise HTTPException(status_code=400, detail="Category not found")
    for field, value in changes.items():
        if field in MULTI_FACETS and value is None:
            value = []  # an explicit null clears the tags
        elif value is None and field in _NEVER_EMPTY:
            continue
        setattr(product, field, value)
    db.commit()
    return _detail(db, product_id)


@router.put("/products/{product_id}/photos", response_model=AdminProductDetail)
def arrange_photos(product_id: int, body: PhotosUpdate, db: Session = Depends(get_db)):
    """Choose the cover, the order, and which photos customers see."""
    product = _detail(db, product_id)
    sent = [*body.shown, *body.hidden]
    have = {*(product.images or []), *(product.hidden_images or [])}
    # Must be exactly the photos we hold, so none is lost or added by mistake.
    if len(set(sent)) != len(sent) or set(sent) != have:
        raise HTTPException(
            status_code=409, detail="The photos changed in the meantime. Please reopen this product."
        )
    product.images, product.hidden_images = body.shown, body.hidden
    db.commit()
    return _detail(db, product_id)


@router.post("/products/{product_id}/variants", response_model=VariantOut, status_code=201)
def add_variant(product_id: int, body: VariantCreate, db: Session = Depends(get_db)):
    if db.get(Product, product_id) is None:
        raise HTTPException(status_code=404, detail="Product not found")
    variant = ProductVariant(
        product_id=product_id, **{**body.model_dump(), "sku": _sku_for(db, body.sku)}
    )
    db.add(variant)
    _commit_unique(db)
    db.refresh(variant)
    return variant


@router.patch("/variants/{variant_id}", response_model=VariantOut)
def update_variant(variant_id: int, body: VariantUpdate, db: Session = Depends(get_db)):
    variant = db.get(ProductVariant, variant_id)
    if variant is None:
        raise HTTPException(status_code=404, detail="Variant not found")
    for field, value in body.model_dump(exclude_unset=True).items():
        if value is not None:  # price, stock and label can't be empty
            setattr(variant, field, value)
    db.commit()
    db.refresh(variant)
    return variant


# ---- Orders ----
@router.get("/orders", response_model=list[AdminOrderRow])
def list_orders(
    status: OrderStatus | None = None,
    db: Session = Depends(get_db),
):
    stmt = select(Order).order_by(Order.created_at.desc())
    if status:
        stmt = stmt.where(Order.status == status)
    return db.scalars(stmt).all()


@router.patch("/orders/{number}", response_model=AdminOrderRow)
def update_order_status(number: str, body: OrderStatusUpdate, db: Session = Depends(get_db)):
    order = db.scalar(select(Order).where(Order.number == number))
    if order is None:
        raise HTTPException(status_code=404, detail="Order not found")
    order.status = body.status
    db.commit()
    db.refresh(order)
    return order


# ---- Contact inbox ----
@router.get("/messages", response_model=list[ContactOut])
def list_messages(unread_only: bool = False, db: Session = Depends(get_db)):
    stmt = select(ContactMessage).order_by(ContactMessage.created_at.desc())
    if unread_only:
        stmt = stmt.where(ContactMessage.is_read.is_(False))
    return db.scalars(stmt).all()


@router.patch("/messages/{message_id}/read", response_model=ContactOut)
def mark_message_read(message_id: int, db: Session = Depends(get_db)):
    msg = db.get(ContactMessage, message_id)
    if msg is None:
        raise HTTPException(status_code=404, detail="Message not found")
    msg.is_read = True
    db.commit()
    db.refresh(msg)
    return msg
