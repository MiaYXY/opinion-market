import Link from "next/link";
import { QuestionStatus } from "@/generated/prisma/client";
import { MarketStatusBadge } from "@/components/market/market-status-badge";
import { EmptyState } from "@/components/ui/empty-state";

type MarketOverviewRow = {
  id: string;
  title: string;
  status: QuestionStatus;
  createdAt: Date;
  closeAt: Date;
  category: {
    name: string;
  };
  _count: {
    votes: number;
  };
};

function formatDate(value: Date) {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(value);
}

export function MarketsOverviewTable({
  markets,
}: {
  markets: MarketOverviewRow[];
}) {
  if (markets.length === 0) {
    return (
      <EmptyState
        title="No markets yet"
        description="Created and submitted markets will appear here."
      />
    );
  }

  return (
    <div className="overflow-x-auto rounded-3xl border border-black/10 bg-white shadow-sm">
      <table className="min-w-full divide-y divide-black/10">
        <thead className="bg-stone-50 text-left text-sm font-medium text-gray-600">
          <tr>
            <th className="px-6 py-4">Title</th>
            <th className="px-6 py-4">Category</th>
            <th className="px-6 py-4">Status</th>
            <th className="px-6 py-4">Total votes</th>
            <th className="px-6 py-4">Close date</th>
            <th className="px-6 py-4">Created at</th>
            <th className="px-6 py-4">Manage</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-black/10 text-sm text-gray-700">
          {markets.map((market) => (
            <tr key={market.id}>
              <td className="px-6 py-4 font-medium text-gray-950">{market.title}</td>
              <td className="px-6 py-4">{market.category.name}</td>
              <td className="px-6 py-4">
                <MarketStatusBadge status={market.status} />
              </td>
              <td className="px-6 py-4">{market._count.votes}</td>
              <td className="px-6 py-4">{formatDate(market.closeAt)}</td>
              <td className="px-6 py-4">{formatDate(market.createdAt)}</td>
              <td className="px-6 py-4">
                <Link
                  href={`/admin/questions/${market.id}`}
                  className="font-medium text-gray-900 hover:text-black"
                >
                  Open
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
