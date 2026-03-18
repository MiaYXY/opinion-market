import Link from "next/link";
import { getCurrentUser } from "@/lib/auth/session";
import { UserMenu } from "@/components/ui/user-menu";

const navItems = [
  { href: "/", label: "Home" },
  { href: "/markets", label: "Markets" },
  { href: "/submit", label: "Submit" },
  { href: "/dashboard", label: "Dashboard" },
];

export async function SiteHeader() {
  const user = await getCurrentUser();
  const visibleNavItems =
    user?.role === "ADMIN" ? [...navItems, { href: "/admin", label: "Admin" }] : navItems;

  return (
    <header className="border-b border-black/10 bg-white/80 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        <Link href="/" className="text-lg font-semibold tracking-tight">
          Opinion Market
        </Link>

        <nav className="flex w-full flex-wrap items-center gap-3 text-sm text-gray-600 lg:w-auto lg:justify-end lg:gap-6">
          {visibleNavItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="transition hover:text-black"
            >
              {item.label}
            </Link>
          ))}

          {user ? (
            <UserMenu
              name={user.name}
              email={user.email}
              phoneNumber={user.phoneNumber}
              username={user.username}
            />
          ) : (
            <Link
              href="/auth/signin"
              className="rounded-full bg-gray-950 px-4 py-2 text-sm font-medium text-white transition hover:bg-gray-800"
            >
              Sign in
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
