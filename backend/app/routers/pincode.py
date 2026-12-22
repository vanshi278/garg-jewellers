"""Pincode delivery check for the product page and checkout.

We ship across India with a courier, so every valid pincode is serviceable;
the lookup (India Post's public directory) only adds the town and state so
the customer can see we read their pincode right. If that lookup is slow or
down we still answer, just without the place name.
"""
from __future__ import annotations

import re
import threading

import httpx
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from app.routers.orders import FREE_SHIPPING_THRESHOLD, SHIPPING_FEE

router = APIRouter(prefix="/api", tags=["pincode"])

_cache: dict[str, tuple[str | None, str | None, bool]] = {}
_lock = threading.Lock()


class PincodeOut(BaseModel):
    pincode: str
    valid: bool
    place: str | None = None
    state: str | None = None
    delivery_days: str = "7–8 days"
    express_available: bool = True
    free_shipping_threshold: str
    shipping_fee: str


def _lookup(pin: str) -> tuple[str | None, str | None, bool]:
    with _lock:
        if pin in _cache:
            return _cache[pin]
    place = state = None
    valid = True
    try:
        r = httpx.get(f"https://api.postalpincode.in/pincode/{pin}", timeout=4)
        data = r.json()[0]
        if data.get("Status") == "Success" and data.get("PostOffice"):
            po = data["PostOffice"][0]
            place = po.get("District") or po.get("Name")
            state = po.get("State")
        elif data.get("Status") == "Error":
            valid = False
    except Exception:  # directory down: don't block the customer
        return None, None, True
    with _lock:
        _cache[pin] = (place, state, valid)
    return place, state, valid


@router.get("/pincode/{pin}", response_model=PincodeOut)
def check_pincode(pin: str):
    if not re.fullmatch(r"[1-9]\d{5}", pin):
        raise HTTPException(status_code=422, detail="Enter a valid 6-digit pincode")
    place, state, valid = _lookup(pin)
    return PincodeOut(
        pincode=pin,
        valid=valid,
        place=place.title() if place else None,
        state=state,
        free_shipping_threshold=str(FREE_SHIPPING_THRESHOLD),
        shipping_fee=str(SHIPPING_FEE),
    )
