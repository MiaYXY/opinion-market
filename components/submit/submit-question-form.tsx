"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

type CategoryOption = {
  id: string;
  name: string;
};

export function SubmitQuestionForm({
  categories,
}: {
  categories: CategoryOption[];
}) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [optionALabel, setOptionALabel] = useState("Yes");
  const [optionBLabel, setOptionBLabel] = useState("No");
  const [closeAt, setCloseAt] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/questions/submit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title,
          description,
          categoryId,
          optionALabel,
          optionBLabel,
          closeAt,
        }),
      });

      const data = (await response.json()) as
        | { success: true; message: string }
        | { error: { message: string } };

      if (!response.ok || "error" in data) {
        setErrorMessage(
          "error" in data
            ? data.error.message
            : "Unable to submit your question.",
        );
        return;
      }

      router.push("/submit?success=submitted");
      router.refresh();
    } catch {
      setErrorMessage("Unable to submit your question.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-6">
      <div className="rounded-3xl border border-black/10 bg-white p-6 shadow-sm">
        <div className="grid gap-5">
          <label className="grid gap-2">
            <span className="text-sm font-medium text-gray-700">Title</span>
            <input
              name="title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              className="rounded-2xl border border-black/10 px-4 py-3 outline-none"
              required
            />
          </label>

          <label className="grid gap-2">
            <span className="text-sm font-medium text-gray-700">Description</span>
            <textarea
              name="description"
              rows={5}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              className="rounded-2xl border border-black/10 px-4 py-3 outline-none"
            />
          </label>

          <label className="grid gap-2">
            <span className="text-sm font-medium text-gray-700">Category</span>
            <select
              name="categoryId"
              value={categoryId}
              onChange={(event) => setCategoryId(event.target.value)}
              className="rounded-2xl border border-black/10 px-4 py-3 outline-none"
              required
            >
              <option value="" disabled>
                Select a category
              </option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </label>

          <label className="grid gap-2">
            <span className="text-sm font-medium text-gray-700">Close date</span>
            <input
              type="date"
              name="closeAt"
              value={closeAt}
              onChange={(event) => setCloseAt(event.target.value)}
              className="rounded-2xl border border-black/10 px-4 py-3 outline-none"
              required
            />
          </label>

          <div className="grid gap-5 md:grid-cols-2">
            <label className="grid gap-2">
              <span className="text-sm font-medium text-gray-700">Option A label</span>
              <input
                name="optionALabel"
                value={optionALabel}
                onChange={(event) => setOptionALabel(event.target.value)}
                className="rounded-2xl border border-black/10 px-4 py-3 outline-none"
                required
              />
            </label>

            <label className="grid gap-2">
              <span className="text-sm font-medium text-gray-700">Option B label</span>
              <input
                name="optionBLabel"
                value={optionBLabel}
                onChange={(event) => setOptionBLabel(event.target.value)}
                className="rounded-2xl border border-black/10 px-4 py-3 outline-none"
                required
              />
            </label>
          </div>

          {errorMessage ? (
            <p className="rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {errorMessage}
            </p>
          ) : null}
        </div>
      </div>

      <div>
        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded-full bg-gray-950 px-5 py-3 text-sm font-medium text-white transition hover:bg-gray-800"
        >
          {isSubmitting ? "Submitting..." : "Submit"}
        </button>
      </div>
    </form>
  );
}
