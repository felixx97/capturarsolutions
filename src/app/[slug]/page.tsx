import { RestaurantMenuView } from "@/components/menu/RestaurantMenuView";

export const dynamic = "force-dynamic";

export default async function RestaurantMenuPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ mesa?: string; addons?: string }>;
}) {
  const { slug } = await params;
  const resolvedSearch = await searchParams;

  return (
    <RestaurantMenuView
      slug={slug}
      mesa={resolvedSearch.mesa}
      addons={resolvedSearch.addons}
    />
  );
}
