import { redirect } from "next/navigation";
import { requireRestaurantAccess } from "@/lib/auth";
import { KitchenClient } from "@/components/kitchen/KitchenClient";

export const dynamic = "force-dynamic";

export default async function KitchenPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const auth = await requireRestaurantAccess(slug, [
    "MASTER",
    "RESTAURANT_ADMIN",
    "KITCHEN",
  ]);

  if ("error" in auth) {
    redirect(`/login?next=/${slug}/cozinha`);
  }

  return (
    <KitchenClient
      restaurant={{
        slug: auth.restaurant.slug,
        name: auth.restaurant.name,
        address: auth.restaurant.address,
      }}
      user={{
        name: auth.session.name,
        role: auth.session.role,
      }}
    />
  );
}
