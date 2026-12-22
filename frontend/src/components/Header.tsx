"use client";

import Link from "next/link";
import { isBareRoute } from "@/lib/chrome";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { useCart } from "@/lib/cart-context";
import { CartIcon, CloseIcon, SearchIcon, UserIcon } from "./icons";
import DesktopNav from "./nav/DesktopNav";
import MobileMenu from "./nav/MobileMenu";

export default function Header() {
  const pathname = usePathname();
  const { count } = useCart();
  const { user } = useAuth();
  const [searching, setSearching] = useState(false);

  if (isBareRoute(pathname)) return null;

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-bg/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 md:px-6">
        <div className="flex items-center gap-2">
          <MobileMenu />
          <Link href="/" className="flex flex-col leading-none">
            <span className="font-display text-lg font-semibold tracking-tight text-ink md:text-xl">
              Garg Jewellers
            </span>
            <span className="eyebrow mt-0.5 text-[0.6rem] text-silver">Jhansi · 925 Silver</span>
          </Link>
        </div>

        <DesktopNav />

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setSearching((s) => !s)}
            className="rounded-full p-2 text-ink-soft transition hover:bg-surface-alt"
            aria-label="Search"
            aria-expanded={searching}
          >
            <SearchIcon className="h-5 w-5" />
          </button>
          <Link
            href={user ? "/account" : "/login"}
            className="flex items-center gap-1.5 rounded-full px-3 py-2 text-sm text-ink-soft transition hover:bg-surface-alt"
            aria-label={user ? "Your account" : "Log in"}
          >
            <UserIcon className="h-5 w-5" />
            <span className="hidden xl:inline">{user ? user.name.split(" ")[0] : "Log in"}</span>
          </Link>
          <Link
            href="/cart"
            className="relative flex items-center gap-1.5 rounded-full px-3 py-2 text-sm text-ink-soft transition hover:bg-surface-alt"
            aria-label="Cart"
          >
            <CartIcon className="h-5 w-5" />
            <span className="hidden xl:inline">Cart</span>
            {count > 0 && (
              <span className="absolute -top-0.5 left-5 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand px-1 text-[0.6rem] font-semibold text-surface">
                {count}
              </span>
            )}
          </Link>
        </div>
      </div>

      {searching && <SearchBar onClose={() => setSearching(false)} />}
    </header>
  );
}

function SearchBar({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    input.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="absolute inset-x-0 top-full border-b border-line bg-bg shadow-[var(--shadow-soft)] animate-[fade_0.15s_ease-out]">
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          if (!q.trim()) return;
          router.push(`/shop?q=${encodeURIComponent(q.trim())}`);
          onClose();
        }}
        className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-3 md:px-6"
      >
        <SearchIcon className="h-5 w-5 flex-shrink-0 text-ink-soft" />
        <input
          ref={input}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search rings, jhumkas, anklets, kadas…"
          className="w-full bg-transparent py-1.5 text-base text-ink outline-none placeholder:text-silver"
          aria-label="Search jewellery"
        />
        <button type="button" onClick={onClose} aria-label="Close search" className="rounded-full p-1.5 text-ink-soft hover:bg-surface-alt">
          <CloseIcon className="h-5 w-5" />
        </button>
      </form>
    </div>
  );
}
