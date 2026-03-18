export function QuestionDescription({
  description,
}: {
  description: string | null;
}) {
  if (!description) {
    return null;
  }

  return (
    <section className="rounded-3xl border border-black/10 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-gray-950">Description</h2>
      <p className="mt-3 max-w-3xl text-base leading-7 text-gray-600">
        {description}
      </p>
    </section>
  );
}

