import { PageShell } from "@/components/ui/page-shell";
import {
  getUserVoteHistory,
  requireAuthenticatedUser,
} from "@/lib/services/user-queries";

function formatDate(value: Date) {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(value);
}

export default async function DashboardHistoryPage() {
  const user = await requireAuthenticatedUser();
  const history = await getUserVoteHistory(user.id);

  return (
    <PageShell
      title="Voting History"
      description="A record of every immutable vote you have submitted."
    >
      <div className="overflow-hidden rounded-3xl border border-black/10 bg-white shadow-sm">
        <table className="min-w-full divide-y divide-black/10">
          <thead className="bg-stone-50 text-left text-sm font-medium text-gray-600">
            <tr>
              <th className="px-6 py-4">Question</th>
              <th className="px-6 py-4">Selected option</th>
              <th className="px-6 py-4">Vote time</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/10 text-sm text-gray-700">
            {history.length === 0 ? (
              <tr>
                <td colSpan={3} className="px-6 py-8 text-center text-gray-500">
                  You haven&apos;t voted on any markets yet.
                </td>
              </tr>
            ) : (
              history.map((vote) => (
                <tr key={vote.id}>
                  <td className="px-6 py-4 font-medium text-gray-950">
                    {vote.questionTitle}
                  </td>
                  <td className="px-6 py-4">{vote.selectedOptionLabel}</td>
                  <td className="px-6 py-4">{formatDate(vote.votedAt)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </PageShell>
  );
}
