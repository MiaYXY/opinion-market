import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/db/prisma";

type MarketByIdPageProps = {
  params: Promise<{
    id: string;
  }>;
};

export const dynamic = "force-dynamic";

export default async function MarketByIdPage({ params }: MarketByIdPageProps) {
  const { id } = await params;

  const market = await prisma.question.findUnique({
    where: { id },
    select: {
      slug: true,
    },
  });

  if (!market) {
    notFound();
  }

  redirect(`/markets/${market.slug}`);
}
