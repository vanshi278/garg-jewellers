"""AI photoshoot schemas."""
from __future__ import annotations

from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field, field_validator


class CandidateOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    label: str = ""
    url: str
    approved: bool
    comment: str | None = None
    # ai | fallback (Gemini failed — owner's photo, enhanced) | stub (AI off) | unknown
    source: str = "ai"


class JobOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    product_id: int
    preset: str
    extra_prompt: str | None = None
    feedback: str | None = None
    reference_urls: list[str] = []
    readiness_hint: str | None = None
    status: str
    piece_description: str | None = None
    piece_kind: str | None = None
    size_answers: dict = {}
    finish_seen: str | None = None
    last_error: str | None = None
    created_at: datetime
    candidates: list[CandidateOut] = []

    @field_validator("size_answers", mode="before")
    @classmethod
    def _none_empty(cls, v):
        return v or {}


class GenerateRequest(BaseModel):
    """Owner-checked inputs for the set (from the 'AI sees' step)."""
    piece_description: str | None = Field(default=None, max_length=1500)
    piece_kind: str
    size_answers: dict = {}
    extra_prompt: str | None = Field(default=None, max_length=500)


class SetRequest(BaseModel):
    """Make the rest of the set from an approved main photo."""
    main_id: int
    shots: list[str] = Field(min_length=1, max_length=8)


class RegenerateRequest(BaseModel):
    # The reviewer's correction, folded into the next generation.
    feedback: str | None = Field(default=None, max_length=1000)


class RejectRequest(BaseModel):
    comment: str | None = Field(default=None, max_length=1000)


class BudgetOut(BaseModel):
    ai_enabled: bool
    limit_inr: Decimal
    spent_inr: Decimal
    remaining_inr: Decimal
    image_cost_inr: Decimal
    images_left: int
    month: str


class BudgetUpdate(BaseModel):
    limit_inr: Decimal = Field(ge=0, le=100000)


class ShotPreview(BaseModel):
    key: str
    label: str
    free: bool = False
    prompt: str


class PreviewOut(BaseModel):
    shots: list[ShotPreview]
    cost_inr: Decimal
