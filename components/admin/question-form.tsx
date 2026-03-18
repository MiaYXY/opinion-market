import { createMarketAction, updateMarketAction } from "@/app/admin/actions";

type CategoryOption = {
  id: string;
  name: string;
};

type QuestionFormProps = {
  mode: "create" | "edit";
  categories: CategoryOption[];
  question?: {
    id: string;
    title: string;
    description: string | null;
    categoryId: string;
    closeAt: Date;
    optionALabel: string;
    optionBLabel: string;
  };
};

function toDateTimeLocal(value: Date) {
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, "0");
  const day = String(value.getDate()).padStart(2, "0");
  const hours = String(value.getHours()).padStart(2, "0");
  const minutes = String(value.getMinutes()).padStart(2, "0");

  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

export function QuestionForm({
  mode,
  categories,
  question,
}: QuestionFormProps) {
  const action =
    mode === "create"
      ? createMarketAction
      : updateMarketAction.bind(null, question!.id);

  return (
    <form action={action} className="grid gap-6">
      <div className="rounded-3xl border border-black/10 bg-white p-6 shadow-sm">
        <div className="grid gap-5">
          <label className="grid gap-2">
            <span className="text-sm font-medium text-gray-700">Title</span>
            <input
              name="title"
              defaultValue={question?.title ?? ""}
              className="rounded-2xl border border-black/10 px-4 py-3 outline-none"
              required
            />
          </label>

          <label className="grid gap-2">
            <span className="text-sm font-medium text-gray-700">Description</span>
            <textarea
              name="description"
              defaultValue={question?.description ?? ""}
              rows={5}
              className="rounded-2xl border border-black/10 px-4 py-3 outline-none"
            />
          </label>

          <label className="grid gap-2">
            <span className="text-sm font-medium text-gray-700">Category</span>
            <select
              name="categoryId"
              defaultValue={question?.categoryId ?? ""}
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
              type="datetime-local"
              name="closeAt"
              defaultValue={
                question ? toDateTimeLocal(question.closeAt) : undefined
              }
              className="rounded-2xl border border-black/10 px-4 py-3 outline-none"
              required
            />
          </label>

          <div className="grid gap-5 md:grid-cols-2">
            <label className="grid gap-2">
              <span className="text-sm font-medium text-gray-700">
                Option A label
              </span>
              <input
                name="optionALabel"
                defaultValue={question?.optionALabel ?? "Yes"}
                className="rounded-2xl border border-black/10 px-4 py-3 outline-none"
                required
              />
            </label>

            <label className="grid gap-2">
              <span className="text-sm font-medium text-gray-700">
                Option B label
              </span>
              <input
                name="optionBLabel"
                defaultValue={question?.optionBLabel ?? "No"}
                className="rounded-2xl border border-black/10 px-4 py-3 outline-none"
                required
              />
            </label>
          </div>
        </div>
      </div>

      <div>
        <button
          type="submit"
          className="rounded-full bg-gray-950 px-5 py-3 text-sm font-medium text-white transition hover:bg-gray-800"
        >
          {mode === "create" ? "Create draft market" : "Save changes"}
        </button>
      </div>
    </form>
  );
}

