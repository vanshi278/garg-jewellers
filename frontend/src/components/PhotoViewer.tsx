"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { sized } from "@/lib/images";

const MAX = 5;
const TAP_ZOOM = 2.5;
const FIT = { s: 1, x: 0, y: 0 };

type View = typeof FIT;
type Point = { x: number; y: number };

/**
 * Full-screen photos. Phone: pinch or double-tap to zoom, drag to look around,
 * swipe for the next photo, swipe down to close. Laptop: scroll wheel, click or
 * the + / − buttons to zoom, drag to look around, arrow keys, Esc.
 */
export default function PhotoViewer({
  images,
  name,
  start,
  startZoomed,
  onIndex,
  onClose,
}: {
  images: string[];
  name: string;
  start: number;
  startZoomed: boolean;
  onIndex: (i: number) => void;
  onClose: () => void;
}) {
  const [index, setIndex] = useState(start);
  const [view, setView] = useState<View>(startZoomed ? { ...FIT, s: TAP_ZOOM } : FIT);
  const [slide, setSlide] = useState<Point>({ x: 0, y: 0 }); // finger offset while swiping
  const [touching, setTouching] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const pointers = useRef(new Map<number, Point>());
  const gesture = useRef({ moved: false, axis: "" as "" | "x" | "y", lastTap: 0, tapAt: { x: 0, y: 0 } });

  /** Keep the zoomed photo from being dragged off the screen. */
  const clamp = useCallback(
    (v: View): View => {
      const box = stage.current;
      const img = box?.querySelectorAll("img")[index];
      if (!box || v.s <= 1) return FIT;
      const w = box.clientWidth;
      const h = box.clientHeight;
      const fit = Math.min(w / (img?.naturalWidth || 1), h / (img?.naturalHeight || 1));
      const maxX = Math.max(0, ((img?.naturalWidth || 1) * fit * v.s - w) / 2);
      const maxY = Math.max(0, ((img?.naturalHeight || 1) * fit * v.s - h) / 2);
      return {
        s: v.s,
        x: Math.max(-maxX, Math.min(maxX, v.x)),
        y: Math.max(-maxY, Math.min(maxY, v.y)),
      };
    },
    [index],
  );

  /** Zoom while keeping the point under the finger / cursor still. */
  const zoomAt = useCallback(
    (factor: number, at?: Point) => {
      setView((v) => {
        const s = Math.max(1, Math.min(MAX, v.s * factor));
        const box = stage.current?.getBoundingClientRect();
        const px = at && box ? at.x - box.left - box.width / 2 : 0;
        const py = at && box ? at.y - box.top - box.height / 2 : 0;
        const k = s / v.s;
        return clamp({ s, x: px - (px - v.x) * k, y: py - (py - v.y) * k });
      });
    },
    [clamp],
  );

  const go = useCallback(
    (step: number) => {
      const next = Math.max(0, Math.min(images.length - 1, index + step));
      setView(FIT);
      setSlide({ x: 0, y: 0 });
      if (next !== index) {
        setIndex(next);
        onIndex(next);
      }
    },
    [index, images.length, onIndex],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
      else if (e.key === "+" || e.key === "=") zoomAt(1.5);
      else if (e.key === "-") zoomAt(1 / 1.5);
      else if (e.key === "Tab") {
        // Keep the focus inside the viewer.
        const all = [...(closeBtn.current?.closest("[role=dialog]")?.querySelectorAll("button") ?? [])]
          .filter((b) => !b.disabled && b.offsetParent !== null);
        const at = all.indexOf(document.activeElement as HTMLButtonElement);
        e.preventDefault();
        all[(at + (e.shiftKey ? -1 : 1) + all.length) % all.length]?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, zoomAt, onClose]);

  // Stop the page behind from scrolling; give the focus back on close.
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeBtn.current?.focus();
    return () => {
      document.body.style.overflow = overflow;
      before?.focus?.({ preventScroll: true });
    };
  }, []);

  // React's wheel handler can't preventDefault, so attach it directly.
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      zoomAt(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0025)), { x: e.clientX, y: e.clientY });
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [zoomAt]);

  function onDown(e: React.PointerEvent) {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 1) {
      gesture.current.moved = false;
      gesture.current.axis = "";
      gesture.current.tapAt = { x: e.clientX, y: e.clientY };
    } else {
      gesture.current.moved = true; // two fingers are never a tap
      setSlide({ x: 0, y: 0 });
    }
    setTouching(true);
  }

  function onMove(e: React.PointerEvent) {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    const now = { x: e.clientX, y: e.clientY };
    const g = gesture.current;

    if (pointers.current.size === 2) {
      const other = [...pointers.current.entries()].find(([id]) => id !== e.pointerId)![1];
      const before = Math.hypot(prev.x - other.x, prev.y - other.y) || 1;
      const after = Math.hypot(now.x - other.x, now.y - other.y);
      pointers.current.set(e.pointerId, now);
      zoomAt(after / before, { x: (now.x + other.x) / 2, y: (now.y + other.y) / 2 });
      return;
    }

    pointers.current.set(e.pointerId, now);
    const total = { x: now.x - g.tapAt.x, y: now.y - g.tapAt.y };
    if (!g.moved && Math.hypot(total.x, total.y) < 8) return;
    g.moved = true;
    if (view.s > 1) {
      setView((v) => clamp({ s: v.s, x: v.x + now.x - prev.x, y: v.y + now.y - prev.y }));
    } else {
      if (!g.axis) g.axis = Math.abs(total.x) > Math.abs(total.y) ? "x" : "y";
      if (g.axis === "x") {
        const atEnd = (index === 0 && total.x > 0) || (index === images.length - 1 && total.x < 0);
        setSlide({ x: atEnd ? total.x / 3 : total.x, y: 0 });
      } else setSlide({ x: 0, y: Math.max(0, total.y) });
    }
  }

  function onUp(e: React.PointerEvent) {
    if (!pointers.current.delete(e.pointerId)) return;
    if (pointers.current.size > 0) {
      // One finger left after a pinch: carry on dragging from here.
      const [rest] = pointers.current.values();
      gesture.current.tapAt = rest;
      return;
    }
    setTouching(false);
    const g = gesture.current;
    const at = { x: e.clientX, y: e.clientY };
    if (e.type === "pointercancel") {
      setSlide({ x: 0, y: 0 });
      return;
    }
    if (!g.moved) {
      const now = Date.now();
      const double = now - g.lastTap < 320;
      g.lastTap = double ? 0 : now;
      // Mouse: one click zooms. Touch: double-tap.
      if (e.pointerType === "mouse" || double) {
        if (view.s > 1) setView(FIT);
        else zoomAt(TAP_ZOOM, at);
      }
      return;
    }
    if (view.s <= 1) {
      if (g.axis === "y" && slide.y > 110) onClose();
      else if (g.axis === "x" && Math.abs(slide.x) > 50) go(slide.x < 0 ? 1 : -1);
      else setSlide({ x: 0, y: 0 });
    }
  }

  const btn =
    "flex h-11 w-11 items-center justify-center rounded-full bg-white/90 text-xl leading-none text-ink shadow-md transition hover:bg-white disabled:opacity-35";

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Photos of ${name}`}
      className="fixed inset-0 z-[100] flex flex-col bg-[#fbf8f3] text-ink"
      style={{ animation: "appear 0.2s ease-out" }}
    >
      <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between p-3 md:p-5">
        <span className="rounded-full bg-white/90 px-3 py-1.5 text-sm font-medium shadow-sm" aria-live="polite">
          {index + 1} / {images.length}
        </span>
        <button ref={closeBtn} type="button" onClick={onClose} aria-label="Close" className={btn}>
          ✕
        </button>
      </div>

      <div
        ref={stage}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        className={`relative min-h-0 flex-1 select-none overflow-hidden ${
          view.s > 1 ? "cursor-grab active:cursor-grabbing" : "cursor-zoom-in"
        }`}
        style={{ touchAction: "none" }}
      >
        <div
          className="flex h-full"
          style={{
            transform: `translate3d(calc(${-index * 100}% + ${slide.x}px), ${slide.y}px, 0)`,
            transition: touching ? "none" : "transform 0.3s ease-out",
          }}
        >
          {images.map((url, i) => (
            <div key={url} className="h-full w-full flex-shrink-0 overflow-hidden" aria-hidden={i !== index}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                // Only the photo on screen and its neighbours are downloaded.
                src={Math.abs(i - index) <= 1 ? sized(url, 2000) : undefined}
                alt={`${name}, photo ${i + 1}`}
                draggable={false}
                className="h-full w-full object-contain"
                style={
                  i === index
                    ? {
                        transform: `translate3d(${view.x}px, ${view.y}px, 0) scale(${view.s})`,
                        transition: touching ? "none" : "transform 0.2s ease-out",
                      }
                    : undefined
                }
              />
            </div>
          ))}
        </div>
      </div>

      {images.length > 1 && (
        <>
          <button
            type="button"
            aria-label="Previous photo"
            onClick={() => go(-1)}
            disabled={index === 0}
            className={`${btn} absolute left-4 top-1/2 hidden -translate-y-1/2 md:flex`}
          >
            ‹
          </button>
          <button
            type="button"
            aria-label="Next photo"
            onClick={() => go(1)}
            disabled={index === images.length - 1}
            className={`${btn} absolute right-4 top-1/2 hidden -translate-y-1/2 md:flex`}
          >
            ›
          </button>
        </>
      )}

      <div className="absolute inset-x-0 bottom-0 z-10 flex items-center justify-center gap-3 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
        <button type="button" aria-label="Zoom out" onClick={() => zoomAt(1 / 1.6)} disabled={view.s <= 1} className={btn}>
          −
        </button>
        <button type="button" aria-label="Zoom in" onClick={() => zoomAt(1.6)} disabled={view.s >= MAX} className={btn}>
          +
        </button>
      </div>
    </div>,
    document.body,
  );
}
