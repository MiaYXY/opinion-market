import { PageShell } from "@/components/ui/page-shell";
import { PlaceholderCard } from "@/components/ui/placeholder-card";
import { requireAuthenticatedUser } from "@/lib/services/user-queries";

export default async function DashboardProfilePage() {
  const user = await requireAuthenticatedUser();

  return (
    <PageShell
      title="Profile"
      description="Basic account details for your Opinion Market profile."
    >
      <PlaceholderCard title="Account">
        Signed in as {user.email ?? user.username ?? "your account"}.
      </PlaceholderCard>
    </PageShell>
  );
}
