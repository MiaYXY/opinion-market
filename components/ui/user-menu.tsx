"use client";

import { signOut } from "next-auth/react";

type UserMenuProps = {
  name: string | null;
  email: string | null;
  phoneNumber?: string | null;
  username?: string | null;
};

export function UserMenu({ name, email, phoneNumber, username }: UserMenuProps) {
  return (
    <div className="flex items-center gap-3">
      <div className="hidden text-right sm:block">
        <p className="text-sm font-medium text-gray-900">
          {username ?? name ?? "Signed in"}
        </p>
        <p className="text-xs text-gray-500">{email ?? phoneNumber ?? "Account"}</p>
      </div>

      <button
        type="button"
        onClick={() => signOut({ callbackUrl: "/" })}
        className="rounded-full bg-gray-950 px-4 py-2 text-sm font-medium text-white transition hover:bg-gray-800"
      >
        Sign out
      </button>
    </div>
  );
}
