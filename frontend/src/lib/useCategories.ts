"use client";

import { useEffect, useState } from "react";
import { api } from "./api";
import type { Category } from "./types";

// Fetched once per page load and shared by every nav component.
let categoriesPromise: Promise<Category[]> | null = null;

export function useCategories(): Category[] {
  const [cats, setCats] = useState<Category[]>([]);
  useEffect(() => {
    let alive = true;
    categoriesPromise ??= api<Category[]>("/api/categories").catch(() => {
      categoriesPromise = null; // allow a retry on the next mount
      return [];
    });
    categoriesPromise.then((c) => {
      if (alive) setCats(c);
    });
    return () => {
      alive = false;
    };
  }, []);
  return cats;
}
