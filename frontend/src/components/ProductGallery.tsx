"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { realPhotos, sized } from "@/lib/images";
import { CategoryIcon } from "./jewelryIcons";
import PhotoViewer from "./PhotoViewer";

const HOVER_ZOOM = 2.2;
const ARROW =
  "absolute top-1/2 z-10 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-surface/90 text-xl text-ink shadow-md backdrop-blur transition hover:bg-surface hover:text-brand-deep disabled:pointer-events-none disabled:opacity-0 md:flex";

/**
 * Product photos. Phone: swipe to slide, tap or pinch to open full screen.
 * Laptop: arrows or drag to slide, hover to magnify, click for full screen.
 */
export default function ProductGallery({ images, name }: { images: string[]; name: string }) {
  const real = realPhotos(images);
  const [active, setActive] = useState(0);
  const [viewer, setViewer] = useState<{ index: number; zoomed: boolean } | null>(null);
  const [lens, setLens] = useState<{ x: number; y: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  const track = useRef<HTMLDivElement>(null);
  const thumbs = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; from: number; start: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);

  const goTo = useCallback((i: number, behavior: ScrollBehavior = "smooth") => {
    const el = track.current;
    if (!el) return;
    const n = Math.max(0, Math.min(el.children.length - 1, i));
    el.scrollTo({ left: n * el.clientWidth, behavior });
  }, []);

  function onScroll() {
    const el = track.current;
    if (el && el.clientWidth) setActive(Math.round(el.scrollLeft / el.clientWidth));
  }

  // Keep the chosen thumbnail in view (without scrolling the page).
  useEffect(() => {
    const rail = thumbs.current;
    const t = rail?.children[active] as HTMLElement | undefined;
    if (rail && t) {
      rail.scrollTo({
        left: t.offsetLeft - rail.offsetLeft - rail.clientWidth / 2 + t.clientWidth / 2,
        behavior: "smooth",
      });
    }
  }, [active]);

  // A history entry, so the phone's Back button closes the viewer, not the page.
  function open(index: number, zoomed = false) {
    if (viewer) return;
    setLens(null);
    window.history.pushState(null, "");
    setViewer({ index, zoomed });
  }
  useEffect(() => {
    if (!viewer) return;
    const close = () => setViewer(null);
    window.addEventListener("popstate", close);
    return () => window.removeEventListener("popstate", close);
  }, [viewer]);

  // --- mouse: drag to slide, hover to magnify (touch uses native scrolling)
  function onPointerDown(e: React.PointerEvent) {
    suppressClick.current = false;
    if (e.pointerType !== "mouse" || e.button !== 0 || !track.current) return;
    drag.current = { x: e.clientX, from: track.current.scrollLeft, start: active, moved: false };
  }
  function onPointerMove(e: React.PointerEvent) {
    if (e.pointerType !== "mouse") return;
    const d = drag.current;
    if (d && track.current) {
      const dx = e.clientX - d.x;
      if (!d.moved && Math.abs(dx) > 6 && real.length > 1) {
        d.moved = true;
        setDragging(true);
        setLens(null);
        track.current.setPointerCapture(e.pointerId);
      }
      if (d.moved) track.current.scrollLeft = d.from - dx;
      return;
    }
    const box = e.currentTarget.getBoundingClientRect();
    setLens({
      x: ((e.clientX - box.left) / box.width) * 100,
      y: ((e.clientY - box.top) / box.height) * 100,
    });
  }
  function endDrag(e: React.PointerEvent) {
    const d = drag.current;
    drag.current = null;
    if (!d?.moved) return;
    suppressClick.current = true; // this was a slide, not a click
    setDragging(false);
    const dx = e.clientX - d.x;
    goTo(Math.abs(dx) > 50 ? d.start + (dx < 0 ? 1 : -1) : d.start);
  }

  if (real.length === 0) {
    return (
      <div className="overflow-hidden rounded-2xl border border-line bg-surface-alt shadow-[var(--shadow-soft)]">
        <div
          className="flex aspect-square w-full flex-col items-center justify-center gap-3"
          style={{
            background:
              "radial-gradient(circle at 50% 32%, var(--color-surface), var(--color-surface-alt))",
          }}
        >
          <CategoryIcon name={name} className="h-24 w-24 text-brand-deep/30" />
          <span className="eyebrow text-silver">925 Sterling Silver</span>
        </div>
      </div>
    );
  }

  const many = real.length > 1;
  return (
    <div
      className="flex min-w-0 flex-col gap-3"
      role="group"
      aria-roledescription="carousel"
      aria-label={`Photos of ${name}`}
    >
      <div className="relative overflow-hidden rounded-2xl border border-line bg-surface-alt shadow-[var(--shadow-soft)]">
        <div
          ref={track}
          onScroll={onScroll}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onPointerLeave={() => setLens(null)}
          onTouchStart={(e) => {
            if (e.touches.length === 2) open(active, true); // pinch
          }}
          className={`no-scrollbar flex select-none overflow-x-auto overscroll-x-contain ${
            dragging ? "cursor-grabbing" : "snap-x snap-mandatory cursor-zoom-in"
          }`}
          // Sideways swipes slide, up/down still scrolls the page, pinch is ours.
          style={{ touchAction: "pan-x pan-y" }}
        >
          {real.map((url, i) => (
            <button
              key={url}
              type="button"
              tabIndex={i === active ? 0 : -1}
              onClick={() => {
                if (!suppressClick.current) open(i);
              }}
              onKeyDown={(e) => {
                if (e.key === "ArrowRight") goTo(i + 1);
                if (e.key === "ArrowLeft") goTo(i - 1);
              }}
              aria-label={`Photo ${i + 1} of ${real.length}. Open full screen`}
              className="aspect-square w-full flex-shrink-0 snap-center snap-always cursor-[inherit] overflow-hidden"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={sized(url, 1200)}
                alt={i === 0 ? name : `${name}, photo ${i + 1}`}
                draggable={false}
                loading={i === 0 ? "eager" : "lazy"}
                fetchPriority={i === 0 ? "high" : "auto"}
                className="h-full w-full object-cover transition-transform duration-200 ease-out"
                style={
                  lens && i === active && !dragging
                    ? {
                        transform: `scale(${HOVER_ZOOM})`,
                        transformOrigin: `${lens.x}% ${lens.y}%`,
                      }
                    : undefined
                }
              />
            </button>
          ))}
        </div>

        {many && (
          <>
            <button
              type="button"
              aria-label="Previous photo"
              disabled={active === 0}
              onClick={() => goTo(active - 1)}
              className={`${ARROW} left-3`}
            >
              ‹
            </button>
            <button
              type="button"
              aria-label="Next photo"
              disabled={active === real.length - 1}
              onClick={() => goTo(active + 1)}
              className={`${ARROW} right-3`}
            >
              ›
            </button>
            <span className="pointer-events-none absolute right-3 top-3 rounded-full bg-ink/60 px-2.5 py-1 text-xs font-medium text-surface">
              {active + 1} / {real.length}
            </span>
            <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center gap-1.5 md:hidden">
              {real.map((u, i) => (
                <span
                  key={u}
                  className={`h-1.5 rounded-full shadow-sm transition-all duration-300 ${
                    i === active ? "w-5 bg-brand ring-1 ring-white/70" : "w-1.5 bg-white ring-1 ring-black/25"
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>

      <p className="text-center text-xs text-ink-soft">
        <span className="md:hidden">{many ? "Swipe for more photos · tap to zoom" : "Tap to zoom"}</span>
        <span className="hidden md:inline">Move over the photo to magnify · click for full screen</span>
      </p>

      {many && (
        <div ref={thumbs} className="no-scrollbar flex gap-2 overflow-x-auto">
          {real.map((url, i) => (
            <button
              key={url}
              type="button"
              onClick={() => goTo(i)}
              className={`h-16 w-16 flex-shrink-0 overflow-hidden rounded-lg border-2 transition ${
                i === active ? "border-brand" : "border-line opacity-70 hover:opacity-100"
              }`}
              aria-label={`Show photo ${i + 1}`}
              aria-current={i === active}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={sized(url, 160)} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}

      {viewer && (
        <PhotoViewer
          images={real}
          name={name}
          start={viewer.index}
          startZoomed={viewer.zoomed}
          onIndex={(i) => goTo(i, "instant")}
          onClose={() => window.history.back()}
        />
      )}
    </div>
  );
}
