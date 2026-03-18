import { PageShell } from "@/components/ui/page-shell";
import { PlaceholderCard } from "@/components/ui/placeholder-card";
import {
  getUserDashboardSummary,
  requireAuthenticatedUser,
} from "@/lib/services/user-queries";

function formatDate(value: Date) {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(value);
}

export default async function DashboardPage() {
  const user = await requireAuthenticatedUser();
  const summary = await getUserDashboardSummary(user.id);

  return (
    <PageShell
      title="Dashboard"
      description="Your account overview and recent voting activity."
    >
      <div className="grid gap-6 md:grid-cols-2">
        <PlaceholderCard title="Account">
          Signed in as {user.username ?? user.email ?? user.phoneNumber ?? "your account"}
        </PlaceholderCard>
        <PlaceholderCard title="Votes cast">
          {summary.voteCount} total vote{summary.voteCount === 1 ? "" : "s"}
        </PlaceholderCard>
      </div>

      <div className="rounded-3xl border border-black/10 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-lg font-semibold text-gray-950">Recent activity</h2>
          <a href="/dashboard/history" className="text-sm font-medium text-gray-700 hover:text-black">
            View full history
          </a>
        </div>

        {summary.recentVotes.length === 0 ? (
          <p className="mt-4 text-sm text-gray-600">
            You haven&apos;t voted on any markets yet.
          </p>
        ) : (
          <div className="mt-4 grid gap-3">
            {summary.recentVotes.map((vote) => (
              <div
                key={vote.id}
                className="rounded-2xl border border-black/10 bg-stone-50 px-4 py-3"
              >
                <p className="font-medium text-gray-950">{vote.questionTitle}</p>
                <p className="mt-1 text-sm text-gray-600">
                  Selected {vote.selectedOptionLabel} on {formatDate(vote.createdAt)}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </PageShell>
  );
}
