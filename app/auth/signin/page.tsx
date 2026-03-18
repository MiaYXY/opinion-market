import { SignInForm } from "@/components/auth/sign-in-form";
import { authProviderConfig } from "@/lib/auth/config";
import { PageShell } from "@/components/ui/page-shell";

type SignInPageProps = {
  searchParams: Promise<{
    callbackUrl?: string;
  }>;
};

export default async function SignInPage({ searchParams }: SignInPageProps) {
  const { callbackUrl } = await searchParams;

  return (
    <PageShell
      title="Sign In"
      description="Sign in to submit questions, vote on markets, and access your Opinion Market account."
    >
      <SignInForm
        hasEmailProvider={authProviderConfig.hasEmailProvider}
        hasGoogleProvider={authProviderConfig.hasGoogleProvider}
        hasWeChatProvider={authProviderConfig.hasWeChatProvider}
        hasPhoneProvider={authProviderConfig.hasPhoneProvider}
        callbackUrl={callbackUrl}
      />
    </PageShell>
  );
}
