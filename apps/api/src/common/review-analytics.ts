import { Prisma } from '@biznes/database';
import type { ReviewDay } from '@biznes/shared';
import type { PrismaService } from '../prisma/prisma.service';
import { citySlug, foodSlug } from './market';

// Prisma stores UTC timestamps without a time zone. Bucket by Lahore calendar day.
export async function reviewAnalytics(
  db: PrismaService,
  scope: { ownerId: string } | { admin: true },
): Promise<ReviewDay[]> {
  const owner =
    'ownerId' in scope
      ? Prisma.sql`AND b."ownerId"=${scope.ownerId}`
      : Prisma.empty;
  const rows = await db.$queryRaw<
    { day: string; rating: number; count: number }[]
  >`
 SELECT to_char(r."createdAt" AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Karachi','YYYY-MM-DD') AS day,
 r.rating,COUNT(*)::int AS count
 FROM "Review" r JOIN "Business" b ON b.id=r."businessId"
 JOIN "City" city ON city.id=b."cityId" AND city.slug=${citySlug}
 JOIN "Category" cat ON cat.id=b."categoryId" AND cat.slug <> 'catering'
 JOIN "Category" food ON food.id=cat."parentId" AND food.slug=${foodSlug}
 WHERE r.status='PUBLISHED' AND b."deletedAt" IS NULL ${owner}
 AND r."createdAt" >= (CURRENT_TIMESTAMP AT TIME ZONE 'UTC') - INTERVAL '30 days'
 GROUP BY 1,2`;
  const today = Date.now() + 5 * 3600000;
  const days = Array.from({ length: 30 }, (_, i) => ({
    day: new Date(today - (29 - i) * 86400000).toISOString().slice(0, 10),
    scores: Array<number>(10).fill(0),
  }));
  const lookup = new Map(days.map((d) => [d.day, d.scores]));
  for (const row of rows) {
    const scores = lookup.get(row.day);
    if (scores) scores[row.rating * 2 - 1] = row.count;
  }
  return days;
}
