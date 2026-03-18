import { PageShell } from "@/components/ui/page-shell";
import { PlaceholderCard } from "@/components/ui/placeholder-card";

type AuthErrorPageProps = {
  searchParams: Promise<{
    error?: string;
  }>;
};

function getAuthErrorMessage(error?: string) {
  switch (error) {
    case "AccessDenied":
      return "Access was denied during sign-in.";
    case "Configuration":
      return "Authentication is not configured correctly yet.";
    case "OAuthSignin":
      return "WeChat scan login could not be started.";
    case "OAuthCallback":
      return "WeChat login could not be completed. The code or state may be invalid.";
    case "Callback":
      return "The OAuth callback is missing required parameters.";
    case "Verification":
      return "That sign-in link is invalid or has expired.";
    default:
      return "We could not complete the sign-in flow.";
  }
}

export default async function AuthErrorPage({
  searchParams,
}: AuthErrorPageProps) {
  const { error } = await searchParams;

  return (
    <PageShell
      title="Authentication Error"
      description="There was a problem completing your sign-in request."
    >
      <PlaceholderCard title="Sign-in issue">
        {getAuthErrorMessage(error)}
      </PlaceholderCard>
    </PageShell>
  );
}
