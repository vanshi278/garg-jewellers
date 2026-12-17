import type { Metadata } from "next";
import ShopView from "@/components/shop/ShopView";
import { parseShopParams, shopTitle } from "@/lib/shop";

type SP = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata({ searchParams }: { searchParams: SP }): Promise<Metadata> {
  const { title } = shopTitle(parseShopParams(await searchParams));
  return { title: `${title} · 925 Sterling Silver | Garg Jewellers` };
}

export default async function ShopPage({ searchParams }: { searchParams: SP }) {
  const state = parseShopParams(await searchParams);
  return <ShopView state={state} basePath="/shop" />;
}
