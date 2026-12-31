import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { MasterClient } from "@/components/master/MasterClient";

export const dynamic = "force-dynamic";

export default async function MasterPage() {
  const session = await getSession();
  if (!session || session.role !== "MASTER") {
    redirect("/login?next=/master");
  }

  return (
    <MasterClient
      user={{
        name: session.name,
        email: session.email,
      }}
    />
  );
}
