import { redirect } from "next/navigation";
import { requireRestaurantAccess } from "@/lib/auth";
import { AdminClient } from "@/components/admin/AdminClient";

export const dynamic = "force-dynamic";

export default async function RestaurantAdminPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const auth = await requireRestaurantAccess(slug, ["MASTER", "RESTAURANT_ADMIN"]);

  if ("error" in auth) {
    redirect(`/login?next=/${slug}/admin`);
  }

  return (
    <AdminClient
      restaurant={JSON.parse(JSON.stringify(auth.restaurant))}
      user={{
        name: auth.session.name,
        email: auth.session.email,
        role: auth.session.role,
      }}
    />
  );
}
