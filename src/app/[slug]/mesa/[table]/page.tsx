import { RestaurantMenuView } from "@/components/menu/RestaurantMenuView";

export const dynamic = "force-dynamic";

export default async function RestaurantTableMenuPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string; table: string }>;
  searchParams: Promise<{ addons?: string }>;
}) {
  const { slug, table } = await params;
  const resolvedSearch = await searchParams;

  return (
    <RestaurantMenuView
      slug={slug}
      mesa={table}
      addons={resolvedSearch.addons}
    />
  );
}
