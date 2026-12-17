"""Public catalogue endpoints: categories, product listing, product detail."""
from collections import Counter
from decimal import Decimal, InvalidOperation

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import String, cast, func, or_, select
from sqlalchemy.orm import Session, selectinload

from app.database import get_db
from app.models.catalogue import Category, Product
from app.schemas.catalogue import (
    CategoryOut,
    ProductCard,
    ProductDetail,
    ProductList,
)
from app.taxonomy import FINISHES, MULTI_FACETS

router = APIRouter(prefix="/api", tags=["catalogue"])

SORTS = ("featured", "newest", "price_asc", "price_desc", "name")


@router.get("/categories", response_model=list[CategoryOut])
def list_categories(db: Session = Depends(get_db)):
    stmt = select(Category).order_by(Category.sort_order, Category.name)
    return db.scalars(stmt).all()


def _keys(raw: str | None, allowed: tuple[str, ...]) -> list[str]:
    """Parse a comma-separated facet param, silently dropping unknown keys
    (a hand-edited URL shouldn't error, it just filters on what's valid)."""
    if not raw:
        return []
    return [k for k in dict.fromkeys(p.strip() for p in raw.split(",")) if k in allowed]


def _json_has_any(col, keys: list[str]):
    """Portable 'JSON list contains any of keys' for SQLite and Postgres:
    the list is stored as text like ["women", "girls"], so match the quoted key."""
    text = cast(col, String)
    return or_(*(text.like(f'%"{k}"%') for k in keys))


def _price(raw: str | None) -> Decimal | None:
    if raw in (None, ""):
        return None
    try:
        value = Decimal(raw)
    except InvalidOperation:
        return None
    return value if value >= 0 else None


@router.get("/products", response_model=ProductList)
def list_products(
    category: str | None = Query(None, description="Category slug(s), comma-separated"),
    q: str | None = Query(None, description="Search text over product name"),
    finish: str | None = Query(None, description="Finish key(s), comma-separated"),
    audience: str | None = Query(None),
    occasions: str | None = Query(None),
    styles: str | None = Query(None),
    stones: str | None = Query(None),
    gift_for: str | None = Query(None),
    bestseller: bool = Query(False, description="Only owner-marked bestsellers"),
    min_price: str | None = Query(None),
    max_price: str | None = Query(None),
    sort: str = Query("featured"),
    page: int = Query(1, ge=1),
    page_size: int = Query(24, ge=1, le=100),
    db: Session = Depends(get_db),
):
    # ---- Scope: active + search (facet counts are computed within this) ----
    scope = [Product.is_active.is_(True)]
    if q:
        scope.append(Product.name.ilike(f"%{q}%"))

    # ---- Category (OR across slugs) ----
    cat_ids: list[int] = []
    if category:
        slugs = [s.strip() for s in category.split(",") if s.strip()]
        cats = db.scalars(select(Category).where(Category.slug.in_(slugs))).all()
        if slugs and not cats:
            raise HTTPException(status_code=404, detail="Category not found")
        cat_ids = [c.id for c in cats]

    # ---- Facet filters (OR within a facet, AND across facets) ----
    facet_filters = []
    finishes = _keys(finish, FINISHES)
    if finishes:
        facet_filters.append(Product.finish.in_(finishes))
    multi_params = {
        "audience": audience,
        "occasions": occasions,
        "styles": styles,
        "stones": stones,
        "gift_for": gift_for,
    }
    for facet, raw in multi_params.items():
        keys = _keys(raw, MULTI_FACETS[facet])
        if keys:
            facet_filters.append(_json_has_any(getattr(Product, facet), keys))
    if bestseller:
        facet_filters.append(Product.is_bestseller.is_(True))
    lo, hi = _price(min_price), _price(max_price)
    if lo is not None:
        facet_filters.append(Product.base_price >= lo)
    if hi is not None:
        facet_filters.append(Product.base_price < hi)

    filters = [*scope, *facet_filters]
    if cat_ids:
        filters.append(Product.category_id.in_(cat_ids))

    total = db.scalar(select(func.count()).select_from(Product).where(*filters)) or 0

    order = {
        "newest": [Product.created_at.desc()],
        "price_asc": [Product.base_price.asc(), Product.id.asc()],
        "price_desc": [Product.base_price.desc(), Product.id.asc()],
        "name": [Product.name.asc()],
    }.get(sort, [Product.is_bestseller.desc(), Product.created_at.desc()])  # featured

    stmt = (
        select(Product)
        .where(*filters)
        .options(selectinload(Product.variants))  # needed for in_stock
        .order_by(*order)
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    items = db.scalars(stmt).all()

    return ProductList(
        items=[ProductCard.model_validate(p) for p in items],
        total=total,
        page=page,
        page_size=page_size,
        facets=_facet_counts(db, scope, cat_ids),
    )


def _facet_counts(db: Session, scope: list, cat_ids: list[int]) -> dict[str, dict[str, int]]:
    """Option counts per facet within the scope (active + search).

    Category counts ignore the category filter (so you can switch category);
    every other facet is counted within the selected categories. The catalogue
    is small (a single showroom), so counting in Python is cheap and portable.
    """
    rows = db.execute(
        select(
            Product.category_id,
            Product.finish,
            Product.audience,
            Product.occasions,
            Product.styles,
            Product.stones,
            Product.gift_for,
            Product.is_bestseller,
        ).where(*scope)
    ).all()

    slugs = dict(db.execute(select(Category.id, Category.slug)).all())
    counts: dict[str, Counter] = {f: Counter() for f in ("category", "finish", "bestseller", *MULTI_FACETS)}

    for r in rows:
        counts["category"][slugs.get(r.category_id, "")] += 1
        if cat_ids and r.category_id not in cat_ids:
            continue
        if r.finish:
            counts["finish"][r.finish] += 1
        for facet in MULTI_FACETS:
            for key in getattr(r, facet) or []:
                counts[facet][key] += 1
        if r.is_bestseller:
            counts["bestseller"]["yes"] += 1

    return {facet: dict(c) for facet, c in counts.items() if c}


@router.get("/products/{slug}", response_model=ProductDetail)
def product_detail(slug: str, db: Session = Depends(get_db)):
    stmt = (
        select(Product)
        .where(Product.slug == slug, Product.is_active.is_(True))
        .options(
            selectinload(Product.variants),
            selectinload(Product.category),
        )
    )
    product = db.scalar(stmt)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return product
