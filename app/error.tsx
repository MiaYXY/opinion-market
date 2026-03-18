"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-3xl flex-col items-center justify-center gap-4 px-6 text-center">
      <h2 className="text-2xl font-semibold text-gray-950">
        Something went wrong
      </h2>
      <p className="text-sm leading-6 text-gray-600">
        {error.message || "An unexpected error occurred while loading this page."}
      </p>
      <button
        type="button"
        onClick={reset}
        className="rounded-full bg-gray-950 px-5 py-3 text-sm font-medium text-white"
      >
        Try again
      </button>
    </div>
  );
}
