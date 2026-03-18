import { redirect } from "next/navigation";
import { UsernameSetupForm } from "@/components/auth/username-setup-form";
import { PageShell } from "@/components/ui/page-shell";
import { getCurrentUser } from "@/lib/auth/session";

type OnboardingPageProps = {
  searchParams: Promise<{
    error?: string;
  }>;
};

export default async function OnboardingPage({
  searchParams,
}: OnboardingPageProps) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/auth/signin");
  }

  if (user.username) {
    redirect("/markets");
  }

  const params = await searchParams;

  return (
    <PageShell
      title="Choose your username"
      description="Pick a unique username to finish setting up your Opinion Market account."
    >
      <UsernameSetupForm error={params.error} />
    </PageShell>
  );
}
