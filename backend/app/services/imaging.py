"""Product image processing.

Every owner upload is enhanced for consistent quality and framing, then
expanded into faithful variants — a zoom crop, and (when the AI background
remover is available) plain-white-bg and dark-bg cutouts. Every variant is a
transform of the *original pixels*, so the jewellery design is never altered.

Background removal uses rembg (U²-Net segmentation); if it isn't installed the
service degrades to enhance + zoom only, so uploads always succeed.
"""
from __future__ import annotations

import logging
from io import BytesIO

from PIL import Image, ImageChops, ImageDraw, ImageEnhance, ImageFilter, ImageFont, ImageOps

log = logging.getLogger("garg.imaging")

CANVAS = 1200  # all outputs are a consistent CANVAS×CANVAS square
WORK_MAX = 2400  # longest side we edit at (the 1.6x zoom crop still fills CANVAS)
WHITE = (255, 255, 255)
DARK = (28, 20, 14)
JPEG_Q = 88


def _load(data: bytes, max_side: int = WORK_MAX) -> Image.Image:
    img = Image.open(BytesIO(data))
    # Phone photos are 12-50 MP; working at full size used >500 MB and crashed
    # the 512 MB server. draft() makes the JPEG decoder itself output smaller.
    img.draft("RGB", (max_side, max_side))
    if img.mode not in ("RGB", "RGBA", "L"):
        exif = img.getexif()
        img = img.convert("RGB")  # palette images resize badly
        img.info["exif"] = exif.tobytes()
    img.thumbnail((max_side, max_side), Image.LANCZOS)
    img = ImageOps.exif_transpose(img)  # honour phone orientation
    return img.convert("RGB")


def shrink(data: bytes, max_side: int = 2048) -> bytes:
    """A smaller JPEG of a reference photo, still sharp enough for the AI."""
    buf = BytesIO()
    _load(data, max_side).save(buf, "JPEG", quality=92)
    return buf.getvalue()


def _enhance(img: Image.Image) -> Image.Image:
    """Consistent, non-destructive quality lift."""
    img = ImageOps.autocontrast(img, cutoff=1)
    img = ImageEnhance.Color(img).enhance(1.07)
    img = ImageEnhance.Sharpness(img).enhance(1.4)
    img = ImageEnhance.Contrast(img).enhance(1.04)
    return img


def _fit(img: Image.Image, bg: tuple[int, int, int]) -> Image.Image:
    """Contain the image, centered, on a CANVAS×CANVAS background."""
    im = img.copy()
    im.thumbnail((CANVAS, CANVAS), Image.LANCZOS)
    canvas = Image.new("RGB", (CANVAS, CANVAS), bg)
    canvas.paste(im, ((CANVAS - im.width) // 2, (CANVAS - im.height) // 2))
    return canvas


def _fit_rgba(rgba: Image.Image) -> Image.Image:
    im = rgba.copy()
    im.thumbnail((CANVAS, CANVAS), Image.LANCZOS)
    canvas = Image.new("RGBA", (CANVAS, CANVAS), (0, 0, 0, 0))
    canvas.paste(im, ((CANVAS - im.width) // 2, (CANVAS - im.height) // 2))
    return canvas


def _zoom(img: Image.Image, factor: float = 1.6) -> Image.Image:
    w, h = img.size
    cw, ch = int(w / factor), int(h / factor)
    left, top = (w - cw) // 2, (h - ch) // 2
    crop = img.crop((left, top, left + cw, top + ch))
    return crop.resize((CANVAS, CANVAS), Image.LANCZOS)


def _cutout(img: Image.Image) -> Image.Image | None:
    """AI background removal → RGBA cutout, or None if disabled/unavailable."""
    from app.config import settings

    if not settings.enable_bg_removal:
        return None
    try:
        from rembg import remove  # heavy import; lazy
    except Exception:
        return None
    try:
        return remove(img).convert("RGBA")
    except Exception:
        log.exception("Background removal failed")
        return None


def _on_bg(rgba: Image.Image, bg: tuple[int, int, int]) -> Image.Image:
    base = Image.new("RGB", rgba.size, bg)
    base.paste(rgba, mask=rgba.split()[3])
    return base


def _jpeg(img: Image.Image) -> bytes:
    buf = BytesIO()
    img.save(buf, "JPEG", quality=JPEG_Q, optimize=True)
    return buf.getvalue()


def to_jpeg(data: bytes) -> bytes:
    """Gemini returns ~2 MB PNGs; a JPEG looks the same at a tenth of the size."""
    img = Image.open(BytesIO(data)).convert("RGB")
    buf = BytesIO()
    img.save(buf, "JPEG", quality=93, optimize=True)
    return buf.getvalue()


INK = (52, 36, 26)


def _main_blobs(mask: Image.Image, grid: int = 160) -> Image.Image:
    """Keep the jewellery and drop stray marks (a line or text the AI added).
    Anything with under 40% of the biggest shape's detail goes, so a pair of earrings stays."""
    w, h = mask.size
    small = mask.filter(ImageFilter.MaxFilter(9)).resize((grid, grid), Image.BOX)
    px = small.load()
    ink = mask.resize((grid, grid), Image.BOX).load()  # real detail, before thickening
    left = {(x, y) for x in range(grid) for y in range(grid) if px[x, y] > 24}
    blobs: list[list[tuple[int, int]]] = []
    while left:
        todo, blob = [left.pop()], []
        while todo:
            x, y = todo.pop()
            blob.append((x, y))
            for n in [(x + i, y + j) for i in (-1, 0, 1) for j in (-1, 0, 1)]:
                if n in left:
                    left.remove(n)
                    todo.append(n)
        blobs.append(blob)
    if len(blobs) < 2:
        return mask

    def is_line(blob: list[tuple[int, int]]) -> bool:
        xs, ys = [x for x, _ in blob], [y for _, y in blob]
        return len(blob) / (max(max(xs) - min(xs), max(ys) - min(ys)) + 1) < 6

    # A drawn line beside the piece is a stray mark (unless everything is thin).
    blobs = [b for b in blobs if not is_line(b)] or blobs
    weight = [sum(ink[xy] for xy in blob) for blob in blobs]
    most = max(weight)
    keep = Image.new("L", (grid, grid), 0)
    for blob, detail in zip(blobs, weight):
        if detail >= most * 0.4:
            for xy in blob:
                keep.putpixel(xy, 255)
    keep = keep.resize((w, h), Image.NEAREST)
    return ImageChops.darker(mask, keep)


def _find_piece(img: Image.Image) -> tuple[Image.Image, tuple[int, int, int, int]] | None:
    """(mask, box) of the jewellery on a plain light background, or None.

    Looks for sharp edges, not darkness: a soft shadow or reflection has no
    sharp edges, so it isn't measured as part of the piece."""
    g = img.convert("L")
    soft = g.filter(ImageFilter.GaussianBlur(max(3, img.width // 160)))
    mask = ImageChops.difference(g, soft).point(lambda v: 255 if v > 11 else 0)
    mask = mask.filter(ImageFilter.MedianFilter(3))  # drop specks
    mask = _main_blobs(mask)
    box = mask.getbbox()
    if not box:
        return None
    x0, y0, x1, y1 = box
    w, h = img.size
    if x1 - x0 < w * 0.08 or y1 - y0 < h * 0.02:
        return None  # nothing believable found
    if x0 <= 2 or y0 <= 2 or x1 >= w - 2 or y1 >= h - 2:
        return None  # cut off by the frame, so its size can't be measured
    return mask, box


def _hole(mask: Image.Image, box: tuple[int, int, int, int]) -> tuple[int, int] | None:
    """Left and right inner edges of a flat bangle, on its middle row."""
    x0, y0, x1, y1 = box
    w, h = x1 - x0, y1 - y0
    if not 0.85 < w / h < 1.18:
        return None  # not a flat circle
    cx, cy = (x0 + x1) // 2, (y0 + y1) // 2
    band = mask.crop((x0, cy - h // 60 - 1, x1, cy + h // 60 + 2))
    cols = [band.crop((i, 0, i + 1, band.height)).getbbox() is not None for i in range(w)]
    left = next((i for i in range(cx - x0, 0, -1) if cols[i]), None)
    right = next((i for i in range(cx - x0, w) if cols[i]), None)
    if left is None or right is None or (right - left) < w * 0.5:
        return None
    if abs((left + right) / 2 - w / 2) > w * 0.06:
        return None  # lopsided: the reading isn't trustworthy
    return x0 + left, x0 + right


def _arrow(draw: ImageDraw.ImageDraw, a: tuple[float, float], b: tuple[float, float], lw: int) -> None:
    """A straight line with a head at each end (horizontal or vertical)."""
    draw.line([a, b], fill=INK, width=lw)
    vertical = a[0] == b[0]
    span = (b[1] - a[1]) if vertical else (b[0] - a[0])
    s = min(lw * 5, span * 0.4)
    for (x, y), d in ((a, 1), (b, -1)):
        pts = ([(x, y), (x - s / 2, y + d * s), (x + s / 2, y + d * s)] if vertical
               else [(x, y), (x + d * s, y - s / 2), (x + d * s, y + s / 2)])
        draw.polygon(pts, fill=INK)


def annotate_dimension(
    data: bytes, label: str, axis: str | None, max_ratio: float | None = None
) -> bytes:
    """Write the owner's real measurement on a white-background photo.

    axis "height"/"width": the arrow runs exactly between the piece's own edges;
    "inner": across the hole of a flat bangle; None: words only. If the piece
    can't be measured reliably (cut off, wrong angle: height/width above
    max_ratio), the size is written without an arrow rather than a wrong one."""
    img = Image.open(BytesIO(data)).convert("RGB")
    found = _find_piece(img)
    if found:
        # Re-frame so the piece is large, with room for the arrow and the words.
        _, (x0, y0, x1, y1) = found
        side = int(max((x1 - x0) * 1.62, (y1 - y0) * 1.75))
        cx, cy = (x0 + x1) // 2, (y0 + y1) // 2
        left, top = cx - side // 2, cy - side // 2
        corner = img.resize((1, 1), box=(0, 0, 8, 8)).getpixel((0, 0))
        frame = Image.new("RGB", (side, side), corner)
        frame.paste(img, (-left, -top))
        img = frame.resize((CANVAS, CANVAS), Image.LANCZOS)
        k = CANVAS / side
        x0, x1 = (x0 - left) * k, (x1 - left) * k
        y0, y1 = (y0 - top) * k, (y1 - top) * k
    else:
        img = _fit(img, WHITE)
    draw = ImageDraw.Draw(img)
    font = ImageFont.load_default(size=44)
    lw, gap = 4, 34
    tb = draw.textbbox((0, 0), label, font=font)
    tw, th = tb[2] - tb[0], tb[3] - tb[1]

    def words(cx: float, cy: float) -> None:
        cx = min(max(cx, tw / 2 + 24), CANVAS - tw / 2 - 24)
        draw.rounded_rectangle(
            [cx - tw / 2 - 16, cy - th / 2 - 14, cx + tw / 2 + 16, cy + th / 2 + 14],
            radius=14, fill=WHITE,
        )
        draw.text((cx - tw / 2 - tb[0], cy - th / 2 - tb[1]), label, fill=INK, font=font)

    ok = found is not None and axis is not None
    if ok and axis == "height" and max_ratio and (y1 - y0) / (x1 - x0) > max_ratio:
        ok = False
    if ok and axis == "height":
        x = x1 + gap + 14
        for y in (y0, y1):
            draw.line([(x1 + 10, y), (x + 16, y)], fill=INK, width=2)
        _arrow(draw, (x, y0), (x, y1), lw)
        words(x + 16 + tw / 2 + 14, (y0 + y1) / 2) if x + tw + 50 < CANVAS else words(x, y1 + gap + th)
    elif ok and axis == "width":
        y = y1 + gap + 14
        for x in (x0, x1):
            draw.line([(x, y1 + 10), (x, y + 16)], fill=INK, width=2)
        _arrow(draw, (x0, y), (x1, y), lw)
        words((x0 + x1) / 2, y + 30 + th)
    elif ok and axis == "inner" and (again := _find_piece(img)) and (hole := _hole(*again)):
        y = (again[1][1] + again[1][3]) / 2
        _arrow(draw, (hole[0], y), (hole[1], y), lw)
        words(sum(hole) / 2, y + 34 + th)
    else:
        words(CANVAS / 2, CANVAS - 70)

    buf = BytesIO()
    img.save(buf, "JPEG", quality=92, optimize=True)
    return buf.getvalue()


def generate_variants(data: bytes) -> list[tuple[str, bytes]]:
    """Return a list of (label, jpeg_bytes). The first is the cover.

    Faithful set: enhanced main, zoom, and — when AI cutout works — white-bg
    and dark-bg. All share identical framing so the gallery stays consistent.
    """
    base = _enhance(_load(data))
    out: list[tuple[str, bytes]] = [
        ("main", _jpeg(_fit(base, WHITE))),
        ("zoom", _jpeg(_zoom(base))),
    ]

    cut = _cutout(base)
    if cut is not None:
        fitted = _fit_rgba(cut)
        out.append(("white", _jpeg(_on_bg(fitted, WHITE))))
        out.append(("dark", _jpeg(_on_bg(fitted, DARK))))
    else:
        log.info("rembg unavailable — background variants skipped")

    return out
