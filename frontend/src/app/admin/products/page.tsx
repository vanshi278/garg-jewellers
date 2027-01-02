"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { formatPrice, parseAmount } from "@/lib/format";
import AiPhotoshoot from "@/components/admin/AiPhotoshoot";
import DescriptionEditor, { writeDescription } from "@/components/admin/DescriptionEditor";
import FacetPicker, { EMPTY_FACETS, type FacetValues } from "@/components/admin/FacetPicker";
import PhotoManager from "@/components/admin/PhotoManager";
import PhotoPicker from "@/components/admin/PhotoPicker";
import ProductDetailsEditor from "@/components/admin/ProductDetailsEditor";
import { realPhotos, sized } from "@/lib/images";
import { FINISH_SWATCH, optionLabel } from "@/lib/taxonomy";
import { shrinkPhoto } from "@/lib/upload";
import type { AdminProduct, AdminProductRow, Category, Variant } from "@/lib/types";

/** Demo products only hold a placehold.co picture, which isn't a photo. */
const hasPhoto = (p: AdminProductRow) => realPhotos(p.images).length > 0;
const needsWords = (p: AdminProductRow) =>
  p.is_active && hasPhoto(p) && (p.description ?? "").length < 200;

export default function AdminProducts() {
  const { token } = useAuth();
  const [products, setProducts] = useState<AdminProductRow[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [expanded, setExpanded] = useState<number | null>(null);
  const [showNew, setShowNew] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const refresh = useCallback(() => {
    if (!token) return;
    api<AdminProductRow[]>("/api/admin/products", { token })
      .then((rows) => {
        setProducts(rows);
        setLoadError(null);
      })
      .catch((err) => setLoadError(err instanceof Error ? err.message : "Couldn't load the products"));
  }, [token]);

  useEffect(() => {
    refresh();
    api<Category[]>("/api/categories").then(setCategories).catch(() => {});
  }, [refresh]);

  // Keep the list in step with edits made in the open product.
  const onEdited = useCallback((d: AdminProduct) => {
    setProducts((rows) =>
      rows.map((r) =>
        r.id === d.id
          ? {
              ...r,
              name: d.name,
              images: d.images,
              base_price: d.base_price,
              finish: d.finish,
              description: d.description,
              is_active: d.is_active,
              is_bestseller: d.is_bestseller,
            }
          : r,
      ),
    );
  }, []);

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-[family-name:var(--font-fraunces)] text-2xl">Products</h1>
          <p className="mt-1 text-sm text-[#a98d68]">
            {products.filter((p) => p.is_active).length} in the shop
            {products.some((p) => !p.is_active) &&
              `, ${products.filter((p) => !p.is_active).length} hidden`}
          </p>
        </div>
        <button
          onClick={() => setShowNew((s) => !s)}
          className="rounded-full bg-[#8a5a34] px-4 py-2 text-sm font-medium text-white hover:bg-[#a06a3e]"
        >
          {showNew ? "Close" : "+ New product"}
        </button>
      </div>

      {loadError && <p className="mt-4 rounded-lg bg-[#3a1f17] p-3 text-sm text-[#f0b29d]">{loadError}</p>}
      {notice && (
        <p role="status" className="mt-4 flex items-start justify-between gap-3 rounded-lg border border-[#5a4326] bg-[#2c2015] p-3 text-sm text-[#e9d8bf]">
          {notice}
          <button onClick={() => setNotice(null)} aria-label="Dismiss" className="text-[#a98d68]">✕</button>
        </p>
      )}

      {showNew && (
        <NewProductForm
          categories={categories}
          token={token}
          onCreated={(id, message) => {
            setShowNew(false);
            setNotice(message);
            setExpanded(id); // open it, so the owner can check everything
            refresh();
          }}
        />
      )}

      <WriteMissing
        products={products.filter(needsWords)}
        token={token}
        onDone={() => {
          setExpanded(null);
          refresh();
        }}
      />

      <ul className="mt-6 flex flex-col gap-2">
        {products.map((p) => (
          <li key={p.id} className="rounded-xl border border-[#3a2b1e] bg-[#211710]">
            <button
              onClick={() => setExpanded(expanded === p.id ? null : p.id)}
              aria-expanded={expanded === p.id}
              className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
            >
              <span className={`flex items-center gap-3 ${p.is_active ? "" : "opacity-60"}`}>
                <span className="h-9 w-9 flex-shrink-0 overflow-hidden rounded bg-[#2c2015]">
                  {p.images[0] && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={sized(p.images[0], 100)} alt="" className="h-full w-full object-cover" />
                  )}
                </span>
                <span>
                  <span className="block text-sm text-[#f2e8da]">
                    {p.name}
                    {p.is_bestseller && (
                      <span className="ml-2 text-[0.6rem] uppercase tracking-wide text-[#d9a968]">
                        ★ Bestseller
                      </span>
                    )}
                  </span>
                  <span className="flex flex-wrap items-center gap-1.5 text-xs text-[#a98d68]">
                    {p.finish && (
                      <span
                        className="inline-block h-2.5 w-2.5 rounded-full"
                        style={{ background: FINISH_SWATCH[p.finish] }}
                        title={optionLabel("finish", p.finish)}
                      />
                    )}
                    from {formatPrice(p.base_price)} ·{" "}
                    {!p.is_active ? "hidden from customers" : p.in_stock ? "in stock" : "sold out"}
                  </span>
                </span>
              </span>
              <span className="flex-shrink-0 text-sm text-[#c9ad86]">{expanded === p.id ? "Close" : "Edit ›"}</span>
            </button>
            {expanded === p.id && (
              <ProductEditor id={p.id} categories={categories} token={token} onEdited={onEdited} />
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** One press to write every missing or very short description. */
function WriteMissing({
  products,
  token,
  onDone,
}: {
  products: AdminProductRow[];
  token: string | null;
  onDone: () => void;
}) {
  const [progress, setProgress] = useState<string | null>(null);
  const [result, setResult] = useState<string | null>(null);

  async function writeAll() {
    const todo = products;
    const cost = (todo.length * 0.25).toFixed(2);
    if (!window.confirm(`Write and save full descriptions for ${todo.length} products? This uses about ₹${cost} of your AI budget.`)) return;
    setResult(null);
    const done: string[] = [];
    let problem = "";
    for (const p of todo) {
      setProgress(`Writing ${done.length + 1} of ${todo.length}: ${p.name}…`);
      try {
        const description = await writeDescription(p.id, p.description ?? "", token);
        await api(`/api/admin/products/${p.id}`, {
          method: "PATCH",
          token,
          body: JSON.stringify({ description }),
        });
        done.push(p.name.trim());
      } catch (err) {
        // Budget, billing or network: the rest would fail the same way.
        problem = ` Stopped at ${p.name.trim()}: ${err instanceof Error ? err.message : "something went wrong"}`;
        break;
      }
    }
    setProgress(null);
    setResult(
      (done.length ? `Written and saved: ${done.join(", ")}. Please open each one and check it.` : "") + problem,
    );
    onDone();
  }

  if (products.length === 0 && !result && !progress) return null;
  return (
    <div className="mt-4 rounded-xl border border-[#5a4326] bg-[#241a12] p-4 text-sm text-[#e9d8bf]">
      {result && <p role="status" className="mb-2">{result}</p>}
      {progress ? (
        <p role="status">{progress}</p>
      ) : (
        products.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>
              {products.length} product{products.length === 1 ? " has" : "s have"} no proper description:{" "}
              <span className="text-[#a98d68]">{products.map((p) => p.name.trim()).join(", ")}</span>
            </span>
            <button
              onClick={writeAll}
              className="rounded-full bg-[#8a5a34] px-4 py-2 text-sm font-medium text-white hover:bg-[#a06a3e]"
            >
              ✨ Write {products.length === 1 ? "it" : `all ${products.length}`} for me
            </button>
          </div>
        )
      )}
    </div>
  );
}

function ProductEditor({
  id,
  categories,
  token,
  onEdited,
}: {
  id: number;
  categories: Category[];
  token: string | null;
  onEdited: (d: AdminProduct) => void;
}) {
  const [detail, setDetail] = useState<AdminProduct | null>(null);
  const [error, setError] = useState<string | null>(null);

  const change = useCallback(
    (d: AdminProduct) => {
      setDetail(d);
      onEdited(d);
    },
    [onEdited],
  );

  const reload = useCallback(() => {
    api<AdminProduct>(`/api/admin/products/${id}`, { token })
      .then(change)
      .catch((err) => setError(err instanceof Error ? err.message : "Couldn't open this product"));
  }, [id, token, change]);

  useEffect(() => {
    reload();
  }, [reload]);

  if (!detail) return <p className="px-4 pb-4 text-sm text-[#a98d68]">{error ?? "Loading…"}</p>;

  return (
    <div className="border-t border-[#3a2b1e] px-4 py-4">
      {detail.is_active && (
        <a
          href={`/product/${encodeURIComponent(detail.slug)}`}
          target="_blank"
          rel="noreferrer"
          className="mb-3 inline-block text-xs text-[#d9a968] underline"
        >
          See it as a customer ↗
        </a>
      )}
      <PhotoManager detail={detail} token={token} onChange={change} />
      <ProductDetailsEditor
        key={`details-${detail.tryon_size_mm}`}
        detail={detail}
        categories={categories}
        token={token}
        onChange={change}
      />
      <DescriptionEditor detail={detail} token={token} onChange={change} />
      <AttributesEditor key={`${detail.id}-${detail.finish}`} detail={detail} token={token} onChange={change} />
      <AiPhotoshoot productId={detail.id} finish={detail.finish} token={token} onApproved={reload} />
      <div className="overflow-x-auto">
        <table className="mt-4 w-full text-sm">
          <thead>
            <tr className="text-left text-[0.65rem] uppercase tracking-wide text-[#a98d68]">
              <th className="pb-2">Size / type</th>
              <th className="pb-2">SKU</th>
              <th className="pb-2">Customer pays ₹</th>
              <th className="pb-2">Stock</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {detail.variants.map((v) => (
              <VariantRow key={v.id} variant={v} token={token} />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function facetsOf(d: AdminProduct): FacetValues {
  return {
    finish: d.finish ?? "",
    audience: d.audience ?? [],
    occasions: d.occasions ?? [],
    styles: d.styles ?? [],
    stones: d.stones ?? [],
    gift_for: d.gift_for ?? [],
    is_bestseller: Boolean(d.is_bestseller),
  };
}

function sameFacets(a: FacetValues, b: FacetValues): boolean {
  const norm = (v: FacetValues) =>
    JSON.stringify({
      ...v,
      audience: [...v.audience].sort(),
      occasions: [...v.occasions].sort(),
      styles: [...v.styles].sort(),
      stones: [...v.stones].sort(),
      gift_for: [...v.gift_for].sort(),
    });
  return norm(a) === norm(b);
}

/** Tag an existing product with finish / audience / occasion / style / stone / gift-for. */
function AttributesEditor({
  detail,
  token,
  onChange,
}: {
  detail: AdminProduct;
  token: string | null;
  onChange: (d: AdminProduct) => void;
}) {
  const [values, setValues] = useState<FacetValues>(() => facetsOf(detail));
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dirty = !sameFacets(values, facetsOf(detail));
  const untagged = !detail.audience?.length && !detail.occasions?.length;

  async function save() {
    setBusy(true);
    setError(null);
    try {
      const updated = await api<AdminProduct>(`/api/admin/products/${detail.id}`, {
        method: "PATCH",
        token,
        body: JSON.stringify({ ...values, finish: values.finish || null }),
      });
      onChange(updated);
      setSaved(true);
      setTimeout(() => setSaved(false), 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-4 rounded-lg border border-[#3a2b1e] bg-[#1b130d] p-3">
      <div className="mb-3 flex items-center justify-between gap-2">
        <p className="text-[0.7rem] uppercase tracking-wide text-[#d9a968]">
          Attributes &amp; filters
        </p>
        {untagged && (
          <span className="rounded-full bg-[#4a2a1a] px-2 py-0.5 text-[0.6rem] text-[#f0b98f]">
            Not tagged yet — won&apos;t appear under Women / Men / Occasion filters
          </span>
        )}
      </div>
      <FacetPicker value={values} onChange={setValues} />
      <div className="mt-3 flex items-center gap-3">
        <button
          onClick={save}
          disabled={!dirty || busy}
          className="rounded-full bg-[#8a5a34] px-4 py-1.5 text-xs font-medium text-white hover:bg-[#a06a3e] disabled:opacity-40"
        >
          {saved ? "Saved ✓" : busy ? "Saving…" : "Save attributes"}
        </button>
        {dirty && !busy && (
          <span className="text-[0.65rem] text-[#a98d68]">Unsaved changes</span>
        )}
        {error && <span className="text-xs text-[#e29b84]">{error}</span>}
      </div>
    </div>
  );
}

function VariantRow({ variant, token }: { variant: Variant; token: string | null }) {
  const [label, setLabel] = useState(variant.label);
  const [price, setPrice] = useState(variant.price);
  const [stock, setStock] = useState(String(variant.stock_qty));
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    setError(null);
    if (!(parseAmount(price) > 0) || !Number.isInteger(parseAmount(stock))) {
      setError("Enter numbers only");
      return;
    }
    setBusy(true);
    try {
      await api(`/api/admin/variants/${variant.id}`, {
        method: "PATCH",
        token,
        body: JSON.stringify({
          label: label.trim() || variant.label,
          price: parseAmount(price),
          stock_qty: parseAmount(stock),
        }),
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Not saved");
    } finally {
      setBusy(false);
    }
  }

  return (
    <tr className="border-t border-[#2c2015]">
      <td className="py-2 text-[#f2e8da]">
        <input
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          maxLength={80}
          aria-label="Size or type"
          className="w-24 rounded border border-[#3a2b1e] bg-[#2c2015] px-2 py-1 text-[#f2e8da]"
        />
        {error && <span className="block text-xs text-[#e29b84]">{error}</span>}
      </td>
      <td className="py-2 text-[#a98d68]">{variant.sku}</td>
      <td className="py-2">
        <input
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          className="w-20 rounded border border-[#3a2b1e] bg-[#2c2015] px-2 py-1 text-[#f2e8da]"
        />
      </td>
      <td className="py-2">
        <input
          value={stock}
          onChange={(e) => setStock(e.target.value)}
          className="w-16 rounded border border-[#3a2b1e] bg-[#2c2015] px-2 py-1 text-[#f2e8da]"
        />
      </td>
      <td className="py-2 text-right">
        <button
          onClick={save}
          disabled={busy}
          className="rounded-full bg-[#8a5a34] px-3 py-1 text-xs text-white hover:bg-[#a06a3e] disabled:opacity-50"
        >
          {saved ? "Saved ✓" : busy ? "…" : "Save"}
        </button>
      </td>
    </tr>
  );
}

function toSlug(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function NewProductForm({
  categories,
  token,
  onCreated,
}: {
  categories: Category[];
  token: string | null;
  onCreated: (id: number, message: string | null) => void;
}) {
  const [f, setF] = useState({
    category_id: "",
    name: "",
    slug: "",
    description: "",
    base_price: "",
    tryon_size_mm: "",
    v_label: "One size",
    v_sku: "",
    v_price: "",
    v_stock: "1",
  });
  const [facets, setFacets] = useState<FacetValues>(EMPTY_FACETS);
  const [photos, setPhotos] = useState<File[]>([]);
  const [autoWrite, setAutoWrite] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  function set(k: keyof typeof f, v: string) {
    setF((prev) => ({ ...prev, [k]: v }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const price = parseAmount(f.v_price);
    const basePrice = f.base_price.trim() ? parseAmount(f.base_price) : price;
    const stock = parseAmount(f.v_stock);
    if (!(price > 0) || !(basePrice > 0)) {
      setError("Please enter prices as numbers, for example 8800.");
      return;
    }
    if (!Number.isInteger(stock) || stock < 0) {
      setError("Please enter the stock as a whole number, for example 1.");
      return;
    }
    if (!facets.finish) {
      setError("Please choose the Finish (the colour of the piece). The AI photos follow it.");
      return;
    }
    setBusy("Creating…");
    let id: number;
    try {
      const made = await api<AdminProduct>("/api/admin/products", {
        method: "POST",
        token,
        body: JSON.stringify({
          category_id: parseInt(f.category_id, 10),
          name: f.name,
          slug: f.slug.trim() || null, // blank → made from the name
          description: f.description || null,
          images: [],
          base_price: basePrice,
          tryon_size_mm: f.tryon_size_mm ? parseFloat(f.tryon_size_mm) : null,
          ...facets,
          variants: [
            {
              label: f.v_label,
              sku: f.v_sku.trim() || null, // blank → generated
              price,
              stock_qty: stock,
            },
          ],
        }),
      });
      id = made.id;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create");
      setBusy(null);
      return;
    }
    // The product exists now, so a problem below is a note, not a failure.
    const why = (err: unknown) => (err instanceof Error ? err.message : "please try again");
    const problems: string[] = [];
    let uploaded = 0;
    try {
      for (const file of photos) {
        setBusy(`Uploading photo ${uploaded + 1} of ${photos.length}…`);
        const form = new FormData();
        form.append("file", await shrinkPhoto(file));
        await api(`/api/admin/products/${id}/images`, { method: "POST", token, body: form });
        uploaded++;
      }
    } catch (err) {
      problems.push(`Only ${uploaded} of ${photos.length} photos were uploaded (${why(err)}). Add the rest below.`);
    }
    let wrote = false;
    if (autoWrite && (uploaded > 0 || f.description.trim())) {
      try {
        setBusy("Writing the description…");
        const description = await writeDescription(id, f.description, token);
        await api(`/api/admin/products/${id}`, {
          method: "PATCH",
          token,
          body: JSON.stringify({ description }),
        });
        wrote = true;
      } catch (err) {
        problems.push(`The full description wasn't written: ${why(err)}`);
      }
    }
    onCreated(
      id,
      [
        `${f.name.trim()} is created.`,
        wrote && "Its description was written by AI, so please read it once below.",
        ...problems,
      ]
        .filter(Boolean)
        .join(" "),
    );
  }

  const input =
    "rounded-lg border border-[#3a2b1e] bg-[#2c2015] px-3 py-2 text-sm text-[#f2e8da] outline-none focus:border-[#8a5a34]";

  return (
    <form
      onSubmit={submit}
      className="mt-4 rounded-xl border border-[#3a2b1e] bg-[#211710] p-4"
    >
      <p className="mb-2 text-[0.7rem] uppercase tracking-wide text-[#d9a968]">Photos</p>
      <PhotoPicker files={photos} onChange={setPhotos} cover />
      <p className="mb-4 mt-2 text-xs text-[#a98d68]">
        Choose several from your gallery, or take several with the camera.
      </p>
      <div className="grid gap-3 md:grid-cols-2">
        <select
          value={f.category_id}
          onChange={(e) => set("category_id", e.target.value)}
          required
          className={input}
        >
          <option value="">Select category…</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <input className={input} placeholder="Product name" value={f.name} onChange={(e) => set("name", e.target.value)} required />
        <input className={input} placeholder={`Web address (optional): ${toSlug(f.name) || "made from the name"}`} value={f.slug} onChange={(e) => set("slug", e.target.value)} />
        <input className={input} placeholder="Price shown in shop ₹ (blank = same as below)" value={f.base_price} onChange={(e) => set("base_price", e.target.value)} />
        <input className={input} type="number" placeholder="Try-on size (mm)" value={f.tryon_size_mm} onChange={(e) => set("tryon_size_mm", e.target.value)} />
      </div>
      <textarea className={`${input} mt-3 w-full`} placeholder="Describe it in 2–3 words, Hindi or English. e.g. phool wale tops, beech mein moti" rows={2} maxLength={3000} value={f.description} onChange={(e) => set("description", e.target.value)} />
      <label className="mt-2 flex items-start gap-2 text-sm text-[#e9d8bf]">
        <input
          type="checkbox"
          checked={autoWrite}
          onChange={(e) => setAutoWrite(e.target.checked)}
          className="mt-0.5 h-4 w-4 accent-[#d9a968]"
        />
        ✨ Turn my words and photos into a full description (about ₹0.25)
      </label>
      <p className="mt-4 mb-2 text-[0.7rem] uppercase tracking-wide text-[#d9a968]">
        Attributes &amp; filters
      </p>
      <div className="rounded-lg border border-[#3a2b1e] bg-[#1b130d] p-3">
        <FacetPicker value={facets} onChange={setFacets} />
      </div>
      <p className="mt-4 mb-2 text-[0.65rem] uppercase tracking-wide text-[#a98d68]">First variant</p>
      <div className="grid gap-3 md:grid-cols-4">
        <input className={input} placeholder="Label (e.g. Size 12)" value={f.v_label} onChange={(e) => set("v_label", e.target.value)} required />
        <input className={input} placeholder="SKU / item code (optional)" value={f.v_sku} onChange={(e) => set("v_sku", e.target.value)} />
        <input className={input} placeholder="Price customer pays ₹" value={f.v_price} onChange={(e) => set("v_price", e.target.value)} required />
        <input className={input} placeholder="Stock" value={f.v_stock} onChange={(e) => set("v_stock", e.target.value)} required />
      </div>
      {error && <p className="mt-3 text-sm text-[#e29b84]">{error}</p>}
      <button
        type="submit"
        disabled={busy !== null}
        className="mt-4 rounded-full bg-[#8a5a34] px-5 py-2 text-sm font-medium text-white hover:bg-[#a06a3e] disabled:opacity-50"
      >
        {busy ?? "Create product"}
      </button>
    </form>
  );
}
