"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import type { AdminProduct } from "@/lib/types";

/** Ask the AI for a full description from a few words + the photos. Saves nothing. */
export async function writeDescription(id: number, notes: string, token: string | null): Promise<string> {
  const r = await api<{ description: string }>(`/api/admin/products/${id}/write-description`, {
    method: "POST",
    token,
    body: JSON.stringify({ notes: notes.trim() || null }),
  });
  return r.description;
}

export default function DescriptionEditor({
  detail,
  token,
  onChange,
}: {
  detail: AdminProduct;
  token: string | null;
  onChange: (d: AdminProduct) => void;
}) {
  const [text, setText] = useState(detail.description ?? "");
  const [before, setBefore] = useState<string | null>(null);
  const [busy, setBusy] = useState<"write" | "save" | null>(null);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dirty = text !== (detail.description ?? "");

  async function run(kind: "write" | "save", fn: () => Promise<void>) {
    setBusy(kind);
    setError(null);
    try {
      await fn();
    } catch (err) {
      setError(err instanceof Error ? err.message : "That didn't work. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  const write = () =>
    run("write", async () => {
      const full = await writeDescription(detail.id, text, token);
      setBefore(text);
      setText(full);
    });

  const save = () =>
    run("save", async () => {
      onChange(
        await api<AdminProduct>(`/api/admin/products/${detail.id}`, {
          method: "PATCH",
          token,
          body: JSON.stringify({ description: text.trim() || null }),
        }),
      );
      setText(text.trim());
      setBefore(null);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    });

  return (
    <div className="mt-4 rounded-lg border border-[#3a2b1e] bg-[#1b130d] p-3">
      <label htmlFor={`desc-${detail.id}`} className="text-[0.7rem] uppercase tracking-wide text-[#d9a968]">
        Description
      </label>
      <p className="mb-2 mt-1 text-xs text-[#a98d68]">
        Type 2–3 words in Hindi or English and press the button. The AI looks at your photos and
        writes the full description. Care instructions are added to the product page by themselves.
      </p>
      <textarea
        id={`desc-${detail.id}`}
        value={text}
        onChange={(e) => setText(e.target.value)}
        disabled={busy !== null}
        rows={text.length > 200 ? 9 : 3}
        maxLength={3000}
        placeholder="e.g. phool wale tops, beech mein moti"
        className="w-full rounded-lg border border-[#3a2b1e] bg-[#2c2015] px-3 py-2 text-sm leading-relaxed text-[#f2e8da] outline-none focus:border-[#8a5a34] disabled:opacity-60"
      />
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={write}
          disabled={busy !== null}
          className="rounded-full border border-[#8a5a34] bg-[#2c2015] px-4 py-2 text-sm text-[#f2e8da] hover:bg-[#3a2b1e] disabled:opacity-50"
        >
          {busy === "write" ? "Writing…" : "✨ Write full description (about ₹0.25)"}
        </button>
        <button
          type="button"
          onClick={save}
          disabled={!dirty || busy !== null}
          className="rounded-full bg-[#8a5a34] px-5 py-2 text-sm font-medium text-white hover:bg-[#a06a3e] disabled:opacity-40"
        >
          {saved ? "Saved ✓" : busy === "save" ? "Saving…" : "Save description"}
        </button>
        {before !== null && busy === null && (
          <button
            type="button"
            onClick={() => {
              setText(before);
              setBefore(null);
            }}
            className="text-xs text-[#c9ad86] underline"
          >
            Undo
          </button>
        )}
        {dirty && busy === null && (
          <span className="text-xs text-[#d9a968]">
            {before !== null ? "Check it, then press Save" : "Not saved yet"}
          </span>
        )}
      </div>
      {error && <p className="mt-2 text-sm text-[#e29b84]">{error}</p>}
    </div>
  );
}
