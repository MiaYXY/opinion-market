import { EmptyState } from "@/components/ui/empty-state";

type UserOverviewRow = {
  id: string;
  username: string | null;
  email: string | null;
  createdAt: Date;
  _count: {
    createdQuestions: number;
    votes: number;
  };
};

function formatDate(value: Date) {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(value);
}

export function UsersOverviewTable({ users }: { users: UserOverviewRow[] }) {
  if (users.length === 0) {
    return (
      <EmptyState
        title="No users yet"
        description="Users will appear here after they sign in."
      />
    );
  }

  return (
    <div className="overflow-x-auto rounded-3xl border border-black/10 bg-white shadow-sm">
      <table className="min-w-full divide-y divide-black/10">
        <thead className="bg-stone-50 text-left text-sm font-medium text-gray-600">
          <tr>
            <th className="px-6 py-4">User ID</th>
            <th className="px-6 py-4">Username</th>
            <th className="px-6 py-4">Email</th>
            <th className="px-6 py-4">Created at</th>
            <th className="px-6 py-4">Submissions</th>
            <th className="px-6 py-4">Votes</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-black/10 text-sm text-gray-700">
          {users.map((user) => (
            <tr key={user.id}>
              <td className="px-6 py-4 font-mono text-xs text-gray-600">{user.id}</td>
              <td className="px-6 py-4 font-medium text-gray-950">
                {user.username ?? "Not set"}
              </td>
              <td className="px-6 py-4">{user.email ?? "No email"}</td>
              <td className="px-6 py-4">{formatDate(user.createdAt)}</td>
              <td className="px-6 py-4">{user._count.createdQuestions}</td>
              <td className="px-6 py-4">{user._count.votes}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
