"""Monthly AI spend cap, in rupees.

Every paid Gemini call is written to `ai_usage` with its estimated cost. Before
any call we check that this calendar month's total (India time) plus the cost
of the planned work stays within the owner's budget; if not, nothing is sent
to Google. This is stricter than Google's own project cap, which can lag ~10
minutes and overshoot.

Costs are estimates (configurable): image ≈ ₹3.5 ($0.039), text ≈ ₹0.10.
Calls are only charged when Gemini is actually enabled; stub mode is free.
"""
from __future__ import annotations

from datetime import datetime, timedelta, timezone
from decimal import ROUND_HALF_UP, Decimal

from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session

from app.config import settings
from app.models.photoshoot import AiUsage, AppSetting

IST = timezone(timedelta(hours=5, minutes=30))
BUDGET_KEY = "ai_monthly_budget_inr"
MAX_BUDGET = Decimal("100000")


class BudgetExceeded(Exception):
    """Raised before a call that would push this month past the budget."""


def _money(x: float | Decimal | str) -> Decimal:
    return Decimal(str(x)).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)


def image_cost() -> Decimal:
    return _money(settings.ai_image_cost_inr)


def text_cost() -> Decimal:
    return _money(settings.ai_text_cost_inr)


def month_start(now: datetime | None = None) -> datetime:
    """Start of the current calendar month in India time, as an aware UTC time."""
    now = (now or datetime.now(timezone.utc)).astimezone(IST)
    return now.replace(day=1, hour=0, minute=0, second=0, microsecond=0).astimezone(timezone.utc)


def get_limit(db: Session) -> Decimal:
    row = db.get(AppSetting, BUDGET_KEY)
    if row is not None:
        try:
            return _money(row.value)
        except Exception:  # noqa: BLE001 — corrupt value: fall back to default
            pass
    return _money(settings.ai_monthly_budget_inr)


def set_limit(db: Session, amount: Decimal) -> Decimal:
    amount = _money(amount)
    if amount < 0 or amount > MAX_BUDGET:
        raise ValueError("Budget must be between ₹0 and ₹1,00,000")
    row = db.get(AppSetting, BUDGET_KEY)
    if row is None:
        db.add(AppSetting(key=BUDGET_KEY, value=str(amount)))
    else:
        row.value = str(amount)
    db.commit()
    return amount


def spent_this_month(db: Session) -> Decimal:
    total = db.scalar(
        select(func.coalesce(func.sum(AiUsage.cost_inr), 0)).where(
            AiUsage.created_at >= month_start()
        )
    )
    return _money(total or 0)


def remaining(db: Session) -> Decimal:
    return max(Decimal("0"), get_limit(db) - spent_this_month(db))


def ensure(db: Session, *, images: int = 0, texts: int = 0) -> None:
    """Raise BudgetExceeded unless the planned calls fit in what's left.
    Free (no-op) when Gemini isn't enabled — stub mode costs nothing."""
    if not settings.gemini_enabled:
        return
    need = image_cost() * images + text_cost() * texts
    left = remaining(db)
    if need > left:
        per = image_cost()
        can = int(left // per) if per > 0 else 0
        tip = (
            f"That's enough for {can} more image(s) — use Redo on single shots, or press "
            "'Change monthly limit' to raise it."
            if can else "Press 'Change monthly limit' to raise it."
        )
        raise BudgetExceeded(
            f"Monthly AI budget reached: ₹{left} left of ₹{get_limit(db)}, this needs "
            f"about ₹{need}. {tip} It resets on the 1st of next month."
        )


def reserve(db: Session, kind: str, count: int, job_id: int | None = None) -> list[int]:
    """Count `count` paid calls BEFORE they are sent, and commit. If the server
    dies halfway the money stays counted, so the cap can't be overshot. Release
    the ones that turn out not to be charged. Commits the caller's session."""
    if not settings.gemini_enabled:
        return []
    ensure(db, **{"images" if kind == "image" else "texts": count})
    cost = image_cost() if kind == "image" else text_cost()
    rows = [AiUsage(kind=kind, cost_inr=cost, job_id=job_id) for _ in range(count)]
    db.add_all(rows)
    db.commit()
    ids = [r.id for r in rows]
    # Two requests at once could both pass ensure(); re-check with both counted.
    if spent_this_month(db) > get_limit(db):
        release(db, ids)
        raise BudgetExceeded(
            "Monthly AI budget reached (another photoshoot is using the rest of it)."
        )
    return ids


def release(db: Session, ids: list[int]) -> None:
    """Un-count calls Google did not charge for, and commit."""
    if ids:
        db.execute(delete(AiUsage).where(AiUsage.id.in_(ids)))
        db.commit()


def status(db: Session) -> dict:
    limit = get_limit(db)
    spent = spent_this_month(db)
    left = max(Decimal("0"), limit - spent)
    per = image_cost()
    return {
        "ai_enabled": settings.gemini_enabled,
        "limit_inr": limit,
        "spent_inr": spent,
        "remaining_inr": left,
        "image_cost_inr": per,
        "images_left": int(left // per) if per > 0 else 0,
        "month": datetime.now(IST).strftime("%B %Y"),
    }
