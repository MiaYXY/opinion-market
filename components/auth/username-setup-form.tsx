import { saveUsernameAction } from "@/app/onboarding/actions";

type UsernameSetupFormProps = {
  error?: string;
};

export function UsernameSetupForm({ error }: UsernameSetupFormProps) {
  return (
    <form
      action={saveUsernameAction}
      className="mx-auto max-w-xl rounded-3xl border border-black/10 bg-white p-6 shadow-sm"
    >
      <label className="block">
        <span className="text-sm font-medium text-gray-700">Username</span>
        <input
          type="text"
          name="username"
          className="mt-2 w-full rounded-2xl border border-black/10 px-4 py-3 text-base outline-none ring-0"
          placeholder="market_maven"
          minLength={3}
          maxLength={20}
          pattern="[A-Za-z0-9_]+"
          required
        />
      </label>

      <p className="mt-3 text-sm text-gray-600">
        Use 3-20 characters with letters, numbers, or underscores.
      </p>

      {error ? (
        <p className="mt-4 rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </p>
      ) : null}

      <button
        type="submit"
        className="mt-5 rounded-full bg-gray-950 px-5 py-3 text-sm font-medium text-white transition hover:bg-gray-800"
      >
        Save
      </button>
    </form>
  );
}
