"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import type {
  AiBudget,
  GenJob,
  PromptPreview,
  SizeQuestion,
  SizeQuestionConfig,
} from "@/lib/types";

/**
 * AI photoshoot, in three steps:
 *  1. Upload 1–4 photos → the AI looks at them (≈ ₹0.10) and says what it sees.
 *  2. Owner checks that description, confirms the piece type and answers the
 *     size questions for that type (necklace length, earring drop, bangle
 *     size…). These build a prompt specific to this product.
 *  3. Generate the set, then approve / redo each shot.
 * Everything is metered against the monthly rupee budget shown at the top.
 */
type Answers = Record<string, string>;

interface Form {
  description: string;
  kind: string;
  answers: Answers;
  extra: string;
}

const input =
  "rounded-lg border border-[#3a2b1e] bg-[#2c2015] px-3 py-2 text-sm text-[#f2e8da] outline-none focus:border-[#8a5a34]";

function formFromJob(job: GenJob): Form {
  const answers: Answers = {};
  for (const [k, v] of Object.entries(job.size_answers ?? {})) answers[k] = String(v);
  return {
    description: job.piece_description ?? "",
    kind: job.piece_kind ?? "other",
    answers,
    extra: job.extra_prompt ?? "",
  };
}

function errMsg(err: unknown, fallback: string): string {
  return err instanceof Error && err.message ? err.message : fallback;
}

export default function AiPhotoshoot({
  productId,
  token,
  onApproved,
}: {
  productId: number;
  token: string | null;
  onApproved: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [job, setJob] = useState<GenJob | null>(null);
  const [form, setForm] = useState<Form | null>(null);
  const [editing, setEditing] = useState(false);
  const [budget, setBudget] = useState<AiBudget | null>(null);
  const [config, setConfig] = useState<SizeQuestionConfig | null>(null);
  const [preview, setPreview] = useState<PromptPreview | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const moreRef = useRef<HTMLInputElement>(null);

  const showJob = useCallback((j: GenJob | null) => {
    setJob(j);
    setForm(j ? formFromJob(j) : null);
    setEditing(j?.status === "described");
    setPreview(null);
  }, []);

  const loadBudget = useCallback(async () => {
    try {
      setBudget(await api<AiBudget>("/api/admin/ai-budget", { token }));
    } catch {
      /* older backend during deploy */
    }
  }, [token]);

  useEffect(() => {
    if (!open) return;
    (async () => {
      try {
        const [jobs, cfg] = await Promise.all([
          api<GenJob[]>(`/api/admin/products/${productId}/photoshoots`, { token }),
          api<SizeQuestionConfig>("/api/admin/photoshoot/size-questions", { token }),
        ]);
        setConfig(cfg);
        showJob(jobs[0] ?? null);
      } catch {
        /* none yet */
      }
      await loadBudget();
    })();
  }, [open, productId, token, showJob, loadBudget]);

  async function run(key: string, fn: () => Promise<void>) {
    setBusy(key);
    setError(null);
    try {
      await fn();
    } catch (err) {
      setError(errMsg(err, "Something went wrong — please try again."));
    } finally {
      setBusy(null);
      loadBudget();
    }
  }

  function analyse() {
    const files = fileRef.current?.files;
    if (!files || files.length === 0) {
      setError("Choose 1–4 clear photos of the piece first.");
      return;
    }
    run("analyse", async () => {
      const body = new FormData();
      Array.from(files).forEach((f) => body.append("files", f));
      const j = await api<GenJob>(`/api/admin/products/${productId}/photoshoot`, {
        method: "POST",
        token,
        body,
      });
      showJob(j);
      if (fileRef.current) fileRef.current.value = "";
    });
  }

  function addMore() {
    const files = moreRef.current?.files;
    if (!job || !files || files.length === 0) return;
    run("more", async () => {
      const body = new FormData();
      Array.from(files).forEach((f) => body.append("files", f));
      const j = await api<GenJob>(`/api/admin/photoshoot/${job.id}/add-references`, {
        method: "POST",
        token,
        body,
      });
      // Keep what the owner already typed; take the AI's fresh look.
      setJob(j);
      setForm((f) => (f ? { ...f, description: j.piece_description ?? f.description } : formFromJob(j)));
    });
  }

  function requestBody(f: Form) {
    return JSON.stringify({
      piece_description: f.description.trim() || null,
      piece_kind: f.kind,
      size_answers: f.answers,
      extra_prompt: f.extra.trim() || null,
    });
  }

  function showPrompts() {
    if (!job || !form) return;
    if (preview) {
      setPreview(null);
      return;
    }
    run("preview", async () => {
      setPreview(
        await api<PromptPreview>(`/api/admin/photoshoot/${job.id}/preview`, {
          method: "POST",
          token,
          body: requestBody(form),
        }),
      );
    });
  }

  function generate() {
    if (!job || !form) return;
    run("generate", async () => {
      const j = await api<GenJob>(`/api/admin/photoshoot/${job.id}/generate`, {
        method: "POST",
        token,
        body: requestBody(form),
      });
      showJob(j);
      onApproved(); // refresh the product (its real size may have been filled in)
    });
  }

  function approve(cid: number) {
    run(`approve-${cid}`, async () => {
      setJob(
        await api<GenJob>(`/api/admin/photoshoot/candidates/${cid}/approve`, {
          method: "POST",
          token,
        }),
      );
      onApproved();
    });
  }

  function redo(cid: number) {
    const feedback = window.prompt(
      "What should the AI fix? (e.g. 'the chain should be longer', 'keep 5 green beads, not 7')",
    );
    if (feedback === null) return;
    run(`redo-${cid}`, async () => {
      setJob(
        await api<GenJob>(`/api/admin/photoshoot/candidates/${cid}/regenerate`, {
          method: "POST",
          token,
          body: JSON.stringify({ feedback: feedback.trim() || null }),
        }),
      );
    });
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="mt-4 rounded-full border border-[#5a4326] bg-[#2c2015] px-4 py-2 text-sm text-[#e9d8bf] hover:border-[#8a5a34]"
      >
        ✨ AI Photoshoot — generate a full professional set
      </button>
    );
  }

  const questions: SizeQuestion[] = (form && config?.questions[form.kind]) || [];
  const missing = questions.filter((q) => q.required && !form?.answers[q.key]);
  const imgCost = Number(budget?.image_cost_inr ?? 3.5);
  const aiOn = budget?.ai_enabled ?? true;

  return (
    <div className="mt-4 rounded-xl border border-[#5a4326] bg-[#241a12] p-4">
      <div className="mb-3 flex items-center justify-between">
        <p className="text-[0.65rem] uppercase tracking-wide text-[#d9a968]">✨ AI Photoshoot</p>
        <button onClick={() => setOpen(false)} className="text-xs text-[#a98d68] hover:text-white">
          Close
        </button>
      </div>

      {budget && <BudgetBar budget={budget} token={token} onChange={setBudget} />}

      {/* Step 1 — photos */}
      <div className="mt-4">
        <p className="mb-2 text-xs text-[#a98d68]">
          {job ? "Start again with new photos:" : "Step 1 — add 1–4 clear photos of the piece (different angles help)."}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            className={`${input} file:mr-3 file:rounded file:border-0 file:bg-[#8a5a34] file:px-3 file:py-1 file:text-white`}
          />
          <button
            onClick={analyse}
            disabled={busy !== null}
            className="rounded-full bg-[#8a5a34] px-5 py-2 text-sm font-medium text-white hover:bg-[#a06a3e] disabled:opacity-50"
          >
            {busy === "analyse" ? "Looking at your photos…" : "Analyse photos"}
          </button>
        </div>
      </div>

      {error && <p className="mt-3 rounded-lg bg-[#3a1f17] p-2 text-sm text-[#f0b29d]">{error}</p>}
      {job?.last_error && !error && (
        <p className="mt-3 rounded-lg bg-[#3a2a17] p-2 text-xs text-[#e9c48f]">⚠ {job.last_error}</p>
      )}

      {job?.readiness_hint && (
        <div className="mt-4 rounded-lg border border-[#5a4326] bg-[#2c2015] p-3 text-sm text-[#e9d8bf]">
          <p className="mb-2">📸 {job.readiness_hint}</p>
          <label className="cursor-pointer text-xs text-[#d9a968] underline">
            {busy === "more" ? "Uploading…" : "Add more photos"}
            <input
              ref={moreRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={addMore}
              className="hidden"
            />
          </label>
        </div>
      )}

      {/* Step 2 — check what the AI sees + size questions */}
      {job && form && editing && (
        <div className="mt-4 flex flex-col gap-4 rounded-lg border border-[#3a2b1e] bg-[#1d150e] p-3">
          <div>
            <p className="text-[0.65rem] uppercase tracking-wide text-[#a98d68]">
              Step 2 — What the AI sees
            </p>
            <p className="mb-2 text-[0.7rem] text-[#7d6648]">
              Fix anything wrong (stone count, colours, chain). The AI keeps exactly what is written here.
            </p>
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              rows={4}
              placeholder="e.g. Antique gold-finish temple pendant: Goddess Lakshmi on a lotus with two elephants, red & green kemp stones, 11 green bead drops, 3-strand black-bead chain"
              className={`${input} w-full`}
            />
          </div>

          <div>
            <p className="mb-2 text-[0.65rem] uppercase tracking-wide text-[#a98d68]">Type of piece</p>
            <select
              value={form.kind}
              onChange={(e) => setForm({ ...form, kind: e.target.value, answers: {} })}
              className={input}
            >
              {config?.kinds.map((k) => (
                <option key={k.key} value={k.key}>
                  {k.label}
                </option>
              ))}
            </select>
          </div>

          {questions.length > 0 && (
            <div className="flex flex-col gap-3">
              <p className="text-[0.65rem] uppercase tracking-wide text-[#a98d68]">
                Size — so it&apos;s drawn at true scale
              </p>
              {questions.map((q) => (
                <SizeField
                  key={q.key}
                  q={q}
                  value={form.answers[q.key] ?? ""}
                  onChange={(v) => setForm({ ...form, answers: { ...form.answers, [q.key]: v } })}
                />
              ))}
            </div>
          )}

          <input
            value={form.extra}
            onChange={(e) => setForm({ ...form, extra: e.target.value })}
            placeholder="Optional note for all shots (e.g. 'show the screw-back clasp')"
            className={`${input} w-full`}
          />

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={generate}
              disabled={busy !== null || missing.length > 0}
              className="rounded-full bg-[#8a5a34] px-5 py-2 text-sm font-medium text-white hover:bg-[#a06a3e] disabled:opacity-50"
            >
              {busy === "generate"
                ? "Generating… (up to a minute)"
                : aiOn
                  ? `Generate photos · up to ₹${(imgCost * 5).toFixed(2)}`
                  : "Generate previews (AI off — free)"}
            </button>
            <button
              onClick={showPrompts}
              disabled={busy !== null || missing.length > 0}
              className="text-xs text-[#d9a968] underline disabled:opacity-50"
            >
              {preview ? "Hide prompts" : busy === "preview" ? "Building…" : "Show the exact prompts"}
            </button>
            {job.status === "ready" && (
              <button onClick={() => setEditing(false)} className="text-xs text-[#a98d68] hover:text-white">
                Cancel
              </button>
            )}
          </div>
          {missing.length > 0 && (
            <p className="text-xs text-[#e9c48f]">Please answer: {missing.map((q) => q.label).join(" · ")}</p>
          )}

          {preview && (
            <div className="flex flex-col gap-2">
              <p className="text-xs text-[#a98d68]">
                {preview.shots.length} photos
                {Number(preview.cost_inr) > 0 && ` · about ₹${Number(preview.cost_inr).toFixed(2)}`}
              </p>
              {preview.shots.map((s) => (
                <details key={s.label} className="rounded border border-[#3a2b1e] bg-[#241a12] p-2">
                  <summary className="cursor-pointer text-xs text-[#e9d8bf]">{s.label}</summary>
                  <p className="mt-2 whitespace-pre-wrap text-[0.7rem] leading-relaxed text-[#bba78a]">
                    {s.prompt}
                  </p>
                </details>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Step 3 — review */}
      {job && job.candidates.length > 0 && (
        <div className="mt-4">
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="text-xs text-[#a98d68]">Your photoshoot — approve the shots you like:</p>
            {!editing && (
              <button onClick={() => setEditing(true)} className="text-xs text-[#d9a968] underline">
                Change details &amp; generate again
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {[...job.candidates].reverse().map((c) => (
              <div key={c.id} className="overflow-hidden rounded-lg border border-[#3a2b1e] bg-[#2c2015]">
                <div className="relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={c.url} alt={c.label} className="aspect-square w-full object-cover" />
                  {c.label && (
                    <span className="absolute left-1 top-1 rounded bg-black/60 px-1.5 py-0.5 text-[0.6rem] text-white">
                      {c.label}
                    </span>
                  )}
                  <SourceBadge source={c.source} />
                </div>
                <div className="flex items-center gap-1 p-1.5">
                  {c.approved ? (
                    <span className="flex-1 text-center text-xs text-[#8fbe9c]">✓ Approved</span>
                  ) : (
                    <>
                      <button
                        onClick={() => approve(c.id)}
                        disabled={busy !== null}
                        className="flex-1 rounded bg-[#4b7157] py-1 text-xs text-white hover:brightness-110 disabled:opacity-50"
                      >
                        Approve
                      </button>
                      <button
                        onClick={() => redo(c.id)}
                        disabled={busy !== null}
                        title={aiOn ? `Costs about ₹${imgCost.toFixed(2)}` : undefined}
                        className="flex-1 rounded border border-[#3a2b1e] py-1 text-xs text-[#c7b7a2] hover:border-[#d9a968] hover:text-[#d9a968] disabled:opacity-50"
                      >
                        {busy === `redo-${c.id}` ? "…" : "Redo"}
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function SizeField({
  q,
  value,
  onChange,
}: {
  q: SizeQuestion;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div>
      <p className="text-sm text-[#f2e8da]">
        {q.label}
        {q.required ? <span className="text-[#e29b84]"> *</span> : <span className="text-[#7d6648]"> (optional)</span>}
      </p>
      {q.help && <p className="text-[0.7rem] text-[#7d6648]">{q.help}</p>}
      {q.type === "choice" ? (
        <div className="mt-2 flex flex-wrap gap-2">
          {q.options?.map(([key, label]) => (
            <button
              key={key}
              type="button"
              aria-pressed={value === key}
              onClick={() => onChange(value === key ? "" : key)}
              className={`rounded-full border px-3 py-1.5 text-xs transition ${
                value === key
                  ? "border-[#d9a968] bg-[#8a5a34] text-white"
                  : "border-[#3a2b1e] bg-[#2c2015] text-[#cbb592] hover:border-[#8a5a34]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      ) : (
        <div className="mt-2 flex items-center gap-2">
          <input
            type="number"
            inputMode="decimal"
            min={0}
            step="0.1"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className={`${input} w-32`}
          />
          {q.unit && <span className="text-xs text-[#a98d68]">{q.unit}</span>}
        </div>
      )}
    </div>
  );
}

function SourceBadge({ source }: { source?: string }) {
  if (source === "fallback")
    return (
      <span className="absolute bottom-1 left-1 right-1 rounded bg-[#7a2e1d]/90 px-1.5 py-0.5 text-center text-[0.6rem] text-white">
        Not AI — generation failed (your photo)
      </span>
    );
  if (source === "stub")
    return (
      <span className="absolute bottom-1 left-1 right-1 rounded bg-black/70 px-1.5 py-0.5 text-center text-[0.6rem] text-[#e9d8bf]">
        Preview only — AI is off
      </span>
    );
  return null;
}

function BudgetBar({
  budget,
  token,
  onChange,
}: {
  budget: AiBudget;
  token: string | null;
  onChange: (b: AiBudget) => void;
}) {
  const [edit, setEdit] = useState(false);
  const [value, setValue] = useState(budget.limit_inr);
  const [err, setErr] = useState<string | null>(null);
  const limit = Number(budget.limit_inr);
  const spent = Number(budget.spent_inr);
  const pct = limit > 0 ? Math.min(100, (spent / limit) * 100) : 100;

  async function save() {
    setErr(null);
    try {
      onChange(
        await api<AiBudget>("/api/admin/ai-budget", {
          method: "PUT",
          token,
          body: JSON.stringify({ limit_inr: Number(value) }),
        }),
      );
      setEdit(false);
    } catch (e) {
      setErr(errMsg(e, "Couldn't save"));
    }
  }

  if (!budget.ai_enabled) {
    return (
      <p className="rounded-lg bg-[#2c2015] p-2 text-xs text-[#cbb592]">
        AI is off (no Gemini key on the server) — you&apos;ll get previews made from your own photo, and nothing is charged.
      </p>
    );
  }

  return (
    <div className="rounded-lg bg-[#2c2015] p-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#e9d8bf]">
        <span>
          AI budget · {budget.month}: <b>₹{spent.toFixed(2)}</b> of ₹{limit.toFixed(2)} used · about{" "}
          {budget.images_left} image{budget.images_left === 1 ? "" : "s"} left
        </span>
        {edit ? (
          <span className="flex items-center gap-1">
            ₹
            <input
              type="number"
              min={0}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              className={`${input} w-24 py-1`}
            />
            <button onClick={save} className="rounded bg-[#8a5a34] px-2 py-1 text-white">
              Save
            </button>
            <button onClick={() => setEdit(false)} className="text-[#a98d68]">
              Cancel
            </button>
          </span>
        ) : (
          <button onClick={() => setEdit(true)} className="text-[#d9a968] underline">
            Change monthly limit
          </button>
        )}
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#1d150e]">
        <div
          className={`h-full ${pct >= 90 ? "bg-[#c0573a]" : "bg-[#d9a968]"}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      {err && <p className="mt-1 text-xs text-[#f0b29d]">{err}</p>}
    </div>
  );
}
