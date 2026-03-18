export function AdminNotice({
  error,
  success,
}: {
  error?: string;
  success?: string;
}) {
  if (!error && !success) {
    return null;
  }

  if (error) {
    return (
      <div className="rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
        {error}
      </div>
    );
  }

  return (
    <div className="rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
      {success}
    </div>
  );
}

