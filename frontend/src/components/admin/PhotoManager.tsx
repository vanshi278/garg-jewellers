"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import { sized } from "@/lib/images";
import { shrinkPhoto } from "@/lib/upload";
import { AddPhotoButtons } from "@/components/admin/PhotoPicker";
import type { AdminProduct } from "@/lib/types";

/** Uploaded photos: add, tick which ones customers see, pick the cover, reorder, delete. */
export default function PhotoManager({
  detail,
  token,
  onChange,
}: {
  detail: AdminProduct;
  token: string | null;
  onChange: (d: AdminProduct) => void;
}) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const shown = detail.images;
  const hidden = detail.hidden_images;

  async function run(label: string, fn: () => Promise<void>) {
    setBusy(label);
    setError(null);
    try {
      await fn();
    } catch (err) {
      setError(err instanceof Error ? err.message : "That didn't work. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  // One at a time, so two uploads can't overwrite each other's list.
  const upload = (files: File[]) =>
    run(`Uploading 1 of ${files.length}…`, async () => {
      for (const [i, file] of files.entries()) {
        setBusy(`Uploading ${i + 1} of ${files.length}…`);
        const form = new FormData();
        form.append("file", await shrinkPhoto(file));
        onChange(
          await api<AdminProduct>(`/api/admin/products/${detail.id}/images`, {
            method: "POST",
            token,
            body: form,
          }),
        );
      }
    });

  const arrange = (nextShown: string[], nextHidden: string[]) =>
    run("Saving…", async () => {
      onChange({ ...detail, images: nextShown, hidden_images: nextHidden }); // show it straight away
      try {
        onChange(
          await api<AdminProduct>(`/api/admin/products/${detail.id}/photos`, {
            method: "PUT",
            token,
            body: JSON.stringify({ shown: nextShown, hidden: nextHidden }),
          }),
        );
      } catch (err) {
        onChange(detail); // put it back as it was
        throw err;
      }
    });

  const without = (list: string[], url: string) => list.filter((u) => u !== url);

  function move(url: string, by: number) {
    const next = without(shown, url);
    next.splice(shown.indexOf(url) + by, 0, url);
    void arrange(next, hidden);
  }

  function remove(url: string) {
    if (!window.confirm("Delete this photo for good? To only hide it from customers, untick it instead.")) return;
    void run("Deleting…", async () => {
      onChange(
        await api<AdminProduct>(`/api/admin/products/${detail.id}/images`, {
          method: "DELETE",
          token,
          body: JSON.stringify({ url }),
        }),
      );
    });
  }

  const small =
    "flex h-9 flex-1 items-center justify-center rounded border border-[#3a2b1e] text-sm text-[#e9d8bf] hover:border-[#8a5a34] disabled:opacity-30";

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1">
        <p className="text-[0.7rem] uppercase tracking-wide text-[#d9a968]">
          Photos ({shown.length} shown{hidden.length > 0 && `, ${hidden.length} hidden`})
        </p>
        <span role="status" className="text-xs text-[#d9a968]">{busy}</span>
      </div>
      <p className="mb-3 text-xs text-[#a98d68]">
        Ticked photos are shown to customers. The cover is the first one they see.
      </p>
      {error && <p className="mb-3 rounded-lg bg-[#3a1f17] p-2 text-sm text-[#f0b29d]">{error}</p>}

      <div className="flex flex-wrap gap-3">
        {[...shown, ...hidden].map((url, n) => {
          const i = shown.indexOf(url);
          const on = i >= 0;
          return (
            <div key={url} className="w-32">
              <div
                className={`relative h-32 w-32 overflow-hidden rounded-lg border-2 bg-[#2c2015] ${
                  i === 0 ? "border-[#d9a968]" : "border-[#3a2b1e]"
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={sized(url, 300)}
                  alt={`Photo ${n + 1}`}
                  loading="lazy"
                  className={`h-full w-full object-cover ${on ? "" : "opacity-35"}`}
                />
                <label className="absolute left-0 top-0 flex cursor-pointer items-center gap-1.5 rounded-br-lg bg-black/70 px-2 py-1.5 text-xs text-white">
                  <input
                    type="checkbox"
                    checked={on}
                    disabled={busy !== null}
                    onChange={() =>
                      on
                        ? arrange(without(shown, url), [...hidden, url])
                        : arrange([...shown, url], without(hidden, url))
                    }
                    className="h-4 w-4 accent-[#d9a968]"
                  />
                  {on ? "Shown" : "Hidden"}
                </label>
              </div>
              {i === 0 ? (
                <p className="flex h-8 items-center justify-center text-xs font-medium text-[#d9a968]">★ Cover</p>
              ) : (
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={() => arrange([url, ...without(shown, url)], without(hidden, url))}
                  className="h-8 w-full text-xs text-[#c9ad86] underline hover:text-white disabled:opacity-40"
                >
                  Make cover
                </button>
              )}
              <div className="flex gap-1">
                <button type="button" aria-label={`Move photo ${n + 1} earlier`} disabled={busy !== null || i < 1} onClick={() => move(url, -1)} className={small}>
                  ←
                </button>
                <button type="button" aria-label={`Move photo ${n + 1} later`} disabled={busy !== null || !on || i === shown.length - 1} onClick={() => move(url, 1)} className={small}>
                  →
                </button>
                <button type="button" aria-label={`Delete photo ${n + 1}`} disabled={busy !== null} onClick={() => remove(url)} className={small}>
                  🗑
                </button>
              </div>
            </div>
          );
        })}
        <AddPhotoButtons onAdd={upload} disabled={busy !== null} />
      </div>
    </div>
  );
}
