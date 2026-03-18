import { ReactNode } from "react";

type PageShellProps = {
  title: string;
  description: string;
  children?: ReactNode;
};

export function PageShell({ title, description, children }: PageShellProps) {
  return (
    <section className="mx-auto flex max-w-6xl flex-col gap-8 px-6 py-12">
      <div className="space-y-3">
        <p className="text-sm font-medium uppercase tracking-[0.24em] text-gray-500">
          Opinion Market v1
        </p>
        <h1 className="text-4xl font-semibold tracking-tight text-gray-950">
          {title}
        </h1>
        <p className="max-w-2xl text-base text-gray-600">{description}</p>
      </div>

      {children}
    </section>
  );
}
