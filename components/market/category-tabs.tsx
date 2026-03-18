import Link from "next/link";

type CategoryTab = {
  slug: string;
  name: string;
};

type CategoryTabsProps = {
  categories: CategoryTab[];
  activeSlug?: string;
};

export function CategoryTabs({ categories, activeSlug }: CategoryTabsProps) {
  const baseClasses =
    "rounded-full px-4 py-2 text-sm font-medium tracking-[-0.01em] transition-all duration-200 ease-out";
  const activeClasses =
    "border border-black/10 bg-stone-100 text-gray-950 shadow-[0_1px_2px_rgba(0,0,0,0.05)] hover:bg-stone-200/80 active:scale-[0.98]";
  const inactiveClasses =
    "border border-black/10 bg-white text-gray-700 hover:border-black/15 hover:bg-stone-50 hover:text-gray-950 active:scale-[0.98]";

  return (
    <div className="flex flex-wrap gap-3">
      <Link
        href="/markets"
        className={`${baseClasses} ${!activeSlug ? activeClasses : inactiveClasses}`}
      >
        All
      </Link>

      {categories.map((category) => {
        const isActive = activeSlug === category.slug;

        return (
          <Link
            key={category.slug}
            href={`/categories/${category.slug}`}
            className={`${baseClasses} ${isActive ? activeClasses : inactiveClasses}`}
          >
            {category.name}
          </Link>
        );
      })}
    </div>
  );
}
