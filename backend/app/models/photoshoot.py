"""AI photoshoot: a GenerationJob holds the reference photos + settings for a
product, and GenerationCandidate rows are the AI's outputs the owner reviews.
"""
from __future__ import annotations

from datetime import datetime, timezone

from decimal import Decimal

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, JSON, Numeric, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class GenerationJob(Base):
    __tablename__ = "generation_jobs"

    id: Mapped[int] = mapped_column(primary_key=True)
    product_id: Mapped[int] = mapped_column(
        ForeignKey("products.id", ondelete="CASCADE"), index=True
    )
    preset: Mapped[str] = mapped_column(String(40), default="white_studio")
    extra_prompt: Mapped[str | None] = mapped_column(Text, nullable=True)
    # The reviewer's latest correction, fed into the next regeneration.
    feedback: Mapped[str | None] = mapped_column(Text, nullable=True)
    # Reference photo URLs (uploaded to storage), reused on regenerate.
    reference_urls: Mapped[list[str]] = mapped_column(JSON, default=list)
    # Optional hint from the AI readiness check ("add a side angle").
    readiness_hint: Mapped[str | None] = mapped_column(Text, nullable=True)
    # described (AI has looked at the photos, owner reviews the description)
    # -> ready (images generated) | failed
    status: Mapped[str] = mapped_column(String(20), default="ready")
    # What the AI saw in the photos (owner-editable). Fed into every shot's
    # prompt so the model knows exactly which details to keep.
    piece_description: Mapped[str | None] = mapped_column(Text, nullable=True)
    # Piece type the prompts are built for (necklace, earring, bangle, ...) and
    # the owner's answers to that type's size questions.
    piece_kind: Mapped[str | None] = mapped_column(String(20), nullable=True)
    size_answers: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    # Metal colour the AI saw, to warn when the product's Finish says otherwise.
    finish_seen: Mapped[str | None] = mapped_column(String(30), nullable=True)
    # Last generation problem, shown to the owner (e.g. "2 shots failed").
    last_error: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)

    candidates: Mapped[list["GenerationCandidate"]] = relationship(
        back_populates="job", cascade="all, delete-orphan"
    )


class GenerationCandidate(Base):
    __tablename__ = "generation_candidates"

    id: Mapped[int] = mapped_column(primary_key=True)
    job_id: Mapped[int] = mapped_column(
        ForeignKey("generation_jobs.id", ondelete="CASCADE"), index=True
    )
    # Which shot in the set this is ("White packshot", "On model", …).
    label: Mapped[str] = mapped_column(String(40), default="")
    url: Mapped[str] = mapped_column(String(600))
    approved: Mapped[bool] = mapped_column(Boolean, default=False)
    comment: Mapped[str | None] = mapped_column(Text, nullable=True)
    # ai = made by Gemini | fallback = Gemini failed, this is the owner's own
    # photo enhanced | stub = AI is off (no key). Never pass a non-AI image off
    # as AI.
    source: Mapped[str] = mapped_column(String(12), default="ai")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)

    job: Mapped[GenerationJob] = relationship(back_populates="candidates")


class AiUsage(Base):
    """One row per paid Gemini call, with its estimated rupee cost. Summed per
    calendar month (IST) to enforce the owner's monthly AI budget."""
    __tablename__ = "ai_usage"

    id: Mapped[int] = mapped_column(primary_key=True)
    kind: Mapped[str] = mapped_column(String(20))  # image | text
    cost_inr: Mapped[Decimal] = mapped_column(Numeric(8, 2))
    job_id: Mapped[int | None] = mapped_column(Integer, nullable=True, index=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow, index=True
    )


class AppSetting(Base):
    """Small owner-editable key/value settings (e.g. the monthly AI budget)."""
    __tablename__ = "app_settings"

    key: Mapped[str] = mapped_column(String(60), primary_key=True)
    value: Mapped[str] = mapped_column(Text)
