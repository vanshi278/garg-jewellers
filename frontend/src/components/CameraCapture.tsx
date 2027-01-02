"use client";

import { useCallback, useEffect, useRef, useState } from "react";

interface Shot {
  file: File;
  url: string;
}

/**
 * Camera window. Opens the device camera (rear camera on phones), lets the
 * owner take as many photos as they like, drop the bad ones, then hands them
 * all back together. Needs https or localhost.
 */
export default function CameraCapture({
  onDone,
  onClose,
  max = 10,
}: {
  onDone: (files: File[]) => void;
  onClose: () => void;
  max?: number;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const urls = useRef<string[]>([]);
  const [shots, setShots] = useState<Shot[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [flash, setFlash] = useState(false);

  const stop = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment", width: { ideal: 1920 }, height: { ideal: 1440 } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
          setReady(true);
        }
      } catch (err) {
        if (cancelled) return;
        const name = (err as { name?: string })?.name;
        setError(
          name === "NotAllowedError"
            ? "Camera access was blocked. Allow it in your browser and try again."
            : "Couldn't open the camera. Your device may not have one, or it's in use.",
        );
      }
    })();
    const made = urls.current;
    return () => {
      cancelled = true;
      stop();
      made.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [stop]);

  // Keep the newest photo in view.
  useEffect(() => {
    stripRef.current?.scrollTo({ left: stripRef.current.scrollWidth, behavior: "smooth" });
  }, [shots.length]);

  const full = shots.length >= max;

  function snap() {
    const video = videoRef.current;
    if (!video || !video.videoWidth || full) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    setFlash(true);
    setTimeout(() => setFlash(false), 120);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const file = new File([blob], `photo-${Date.now()}.jpg`, { type: "image/jpeg" });
        const url = URL.createObjectURL(blob);
        urls.current.push(url);
        setShots((s) => (s.length >= max ? s : [...s, { file, url }]));
      },
      "image/jpeg",
      0.9,
    );
  }

  function close() {
    if (shots.length > 0 && !window.confirm(`Throw away ${shots.length} photo(s)?`)) return;
    onClose();
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Take photos"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 sm:p-4"
    >
      <div className="flex max-h-full w-full max-w-lg flex-col border-[#3a2b1e] bg-[#211710] p-4 sm:rounded-2xl sm:border">
        <div className="mb-3 flex items-center justify-between">
          <p className="font-[family-name:var(--font-fraunces)] text-lg text-[#f2e8da]">
            Take photos{" "}
            <span className="text-sm text-[#a98d68]">
              {shots.length > 0 && `${shots.length}${full ? " (maximum)" : ""}`}
            </span>
          </p>
          <button type="button" onClick={close} className="h-10 w-10 text-[#c7b7a2] hover:text-white" aria-label="Close camera">
            ✕
          </button>
        </div>

        {error ? (
          <p className="rounded-lg bg-[#2c2015] px-4 py-6 text-center text-sm text-[#e29b84]">{error}</p>
        ) : (
          <div className="relative min-h-0 overflow-hidden rounded-xl bg-black">
            <video ref={videoRef} playsInline muted className="max-h-[58vh] w-full object-contain" />
            {flash && <div className="absolute inset-0 bg-white/80" />}
          </div>
        )}

        {shots.length > 0 && (
          <div ref={stripRef} className="mt-3 flex flex-shrink-0 gap-2 overflow-x-auto pb-1 pt-2">
            {shots.map((s, i) => (
              <div key={s.url} className="relative h-16 w-16 flex-shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={s.url} alt={`Photo ${i + 1}`} className="h-full w-full rounded-lg object-cover" />
                <button
                  type="button"
                  onClick={() => setShots((all) => all.filter((x) => x.url !== s.url))}
                  aria-label={`Remove photo ${i + 1}`}
                  className="absolute -right-1.5 -top-1.5 flex h-6 w-6 items-center justify-center rounded-full border border-[#5a4326] bg-[#1b130d] text-xs text-white"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="mt-4 grid flex-shrink-0 grid-cols-3 items-center">
          <span className="text-xs text-[#a98d68]">
            {shots.length === 0 ? "Take as many as you need" : full ? "" : "Keep going, or press Use"}
          </span>
          <button
            type="button"
            onClick={snap}
            disabled={!ready || full}
            aria-label="Take a photo"
            className="mx-auto h-16 w-16 rounded-full border-4 border-[#8a5a34] bg-[#f2e8da] transition active:scale-90 disabled:opacity-40"
          />
          <button
            type="button"
            onClick={() => onDone(shots.map((s) => s.file))}
            disabled={shots.length === 0}
            className="ml-auto rounded-full bg-[#8a5a34] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#a06a3e] disabled:opacity-40"
          >
            Use {shots.length || ""} photo{shots.length === 1 ? "" : "s"}
          </button>
        </div>
      </div>
    </div>
  );
}
