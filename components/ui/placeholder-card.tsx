import { ReactNode } from "react";

type PlaceholderCardProps = {
  title: string;
  children: ReactNode;
};

export function PlaceholderCard({ title, children }: PlaceholderCardProps) {
  return (
    <div className="rounded-2xl border border-black/10 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-medium text-gray-950">{title}</h2>
      <div className="mt-3 text-sm leading-6 text-gray-600">{children}</div>
    </div>
  );
}
