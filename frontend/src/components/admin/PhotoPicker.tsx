"use client";

import { useEffect, useRef, useState } from "react";
import CameraCapture from "@/components/CameraCapture";

const dashed =
  "grid h-24 w-24 cursor-pointer place-items-center rounded-lg border border-dashed border-[#5a4326] text-center text-xs leading-tight text-[#c9ad86] hover:border-[#8a5a34] disabled:opacity-50";

/** "+ Gallery" and "Camera" buttons; both can add several photos at once. */
export function AddPhotoButtons({
  onAdd,
  disabled = false,
  max = 10,
}: {
  onAdd: (files: File[]) => void;
  disabled?: boolean;
  max?: number;
}) {
  const [camera, setCamera] = useState(false);
  return (
    <>
      <label className={`${dashed} ${disabled ? "pointer-events-none opacity-50" : ""}`}>
        + Gallery
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          multiple
          disabled={disabled}
          onChange={(e) => {
            const files = Array.from(e.target.files ?? []).slice(0, max);
            e.target.value = "";
            if (files.length) onAdd(files);
          }}
          className="sr-only"
        />
      </label>
      <button type="button" onClick={() => setCamera(true)} disabled={disabled} className={dashed}>
        📷 Camera
      </button>
      {camera && (
        <CameraCapture
          max={max}
          onDone={(files) => {
            setCamera(false);
            onAdd(files);
          }}
          onClose={() => setCamera(false)}
        />
      )}
    </>
  );
}

/** Photos chosen but not uploaded yet: remove any, and choose the cover. */
export default function PhotoPicker({
  files,
  onChange,
  max = 10,
  cover = false,
}: {
  files: File[];
  onChange: (files: File[]) => void;
  max?: number;
  cover?: boolean;
}) {
  const cache = useRef(new Map<File, string>());
  const [urls, setUrls] = useState<Map<File, string>>(new Map());

  useEffect(() => {
    const map = cache.current;
    for (const f of files) if (!map.has(f)) map.set(f, URL.createObjectURL(f));
    for (const [f, u] of map) {
      if (!files.includes(f)) {
        URL.revokeObjectURL(u);
        map.delete(f);
      }
    }
    setUrls(new Map(map));
  }, [files]);

  useEffect(() => {
    const map = cache.current;
    return () => {
      map.forEach((u) => URL.revokeObjectURL(u));
      map.clear();
    };
  }, []);

  return (
    <div className="flex flex-wrap gap-2">
      {files.map((f, i) => (
        <div key={`${f.name}-${f.lastModified}-${i}`} className="w-24">
          <div className="relative h-24 w-24 overflow-hidden rounded-lg border border-[#3a2b1e] bg-[#2c2015]">
            {urls.get(f) && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={urls.get(f)} alt={`Chosen photo ${i + 1}`} className="h-full w-full object-cover" />
            )}
            <button
              type="button"
              onClick={() => onChange(files.filter((x) => x !== f))}
              aria-label={`Remove photo ${i + 1}`}
              className="absolute right-1 top-1 flex h-7 w-7 items-center justify-center rounded-full bg-black/70 text-sm text-white"
            >
              ✕
            </button>
          </div>
          {cover &&
            (i === 0 ? (
              <p className="mt-1 text-center text-[0.7rem] text-[#d9a968]">★ Cover</p>
            ) : (
              <button
                type="button"
                onClick={() => onChange([f, ...files.filter((x) => x !== f)])}
                className="mt-1 w-full text-center text-[0.7rem] text-[#a98d68] underline hover:text-white"
              >
                Make cover
              </button>
            ))}
        </div>
      ))}
      {files.length < max && (
        <AddPhotoButtons
          max={max - files.length}
          onAdd={(more) => onChange([...files, ...more].slice(0, max))}
        />
      )}
    </div>
  );
}
