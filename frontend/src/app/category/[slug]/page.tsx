import ShopView from "@/components/shop/ShopView";
import { parseShopParams } from "@/lib/shop";

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  return (
    <ShopView
      state={parseShopParams(sp)}
      basePath={`/category/${encodeURIComponent(slug)}`}
      lockedCategory={slug}
    />
  );
}
