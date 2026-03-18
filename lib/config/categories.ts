export type CategorySeed = {
  slug: string;
  name: string;
  description: string;
  sortOrder: number;
  isActive: boolean;
};

export const CATEGORY_CONFIG: readonly CategorySeed[] = [
  {
    slug: "tech",
    name: "Tech",
    description: "AI, software, consumer products, and platform shifts.",
    sortOrder: 1,
    isActive: true,
  },
  {
    slug: "politics",
    name: "Politics",
    description: "Elections, public policy, institutions, and political events.",
    sortOrder: 2,
    isActive: true,
  },
  {
    slug: "finance",
    name: "Finance",
    description: "Markets, macro trends, digital assets, and business signals.",
    sortOrder: 3,
    isActive: true,
  },
  {
    slug: "sports",
    name: "Sports",
    description: "Teams, tournaments, records, and major competitive events.",
    sortOrder: 4,
    isActive: true,
  },
  {
    slug: "culture",
    name: "Culture",
    description: "Broad cultural trends, identity shifts, and shared social moments.",
    sortOrder: 5,
    isActive: true,
  },
  {
    slug: "music",
    name: "Music",
    description: "Artists, releases, charts, tours, and major music moments.",
    sortOrder: 6,
    isActive: true,
  },
  {
    slug: "film",
    name: "Film",
    description: "Movies, directors, box office, awards, and industry buzz.",
    sortOrder: 7,
    isActive: true,
  },
  {
    slug: "books",
    name: "Books",
    description: "Authors, releases, literary trends, and breakout titles.",
    sortOrder: 8,
    isActive: true,
  },
  {
    slug: "people",
    name: "People",
    description: "Public figures, creators, executives, and notable personalities.",
    sortOrder: 9,
    isActive: true,
  },
  {
    slug: "society",
    name: "Society",
    description: "Social trends, public behavior, norms, and collective sentiment.",
    sortOrder: 10,
    isActive: true,
  },
] as const;
