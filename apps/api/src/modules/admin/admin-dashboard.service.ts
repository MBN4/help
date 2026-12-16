import { reviewAnalytics } from '../../common/review-analytics';
import { market, citySlug, foodSlug } from '../../common/market';
import { Injectable } from '@nestjs/common';
import { BusinessStatus } from '@biznes/database';
import type { AdminDashboard } from '@biznes/shared';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class AdminDashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async getDashboard(): Promise<AdminDashboard> {
    const [
      reviewDays,
      ratings,
      topAreas,
      statusGroups,
      totalUsers,
      totalReviews,
      pendingClaimsCount,
      openReportsCount,
      photosPendingCount,
    ] = await Promise.all([
      reviewAnalytics(this.prisma, { admin: true }),
      this.prisma.review.groupBy({
        by: ['rating'],
        where: { business: market, status: 'PUBLISHED' },
        _count: { _all: true },
      }),
      this.prisma.$queryRaw<AdminDashboard['topAreas']>`
        SELECT c.name, c.slug, COUNT(*)::int AS count
        FROM "Business" b JOIN "Area" c ON c.id = b."areaId"
JOIN "City" city ON city.id=b."cityId" AND city.slug=${citySlug}
JOIN "Category" cat ON cat.id=b."categoryId" AND cat.slug <> 'catering'
JOIN "Category" food ON food.id=cat."parentId" AND food.slug=${foodSlug}
        WHERE b.status = 'PUBLISHED' AND b."deletedAt" IS NULL
        GROUP BY c.id, c.name, c.slug
        ORDER BY count DESC, c.name ASC LIMIT 5
      `,
      this.prisma.business.groupBy({
        by: ['status'],
        where: { ...market, deletedAt: null },
        _count: { _all: true },
      }),
      this.prisma.user.count(),
      this.prisma.review.count({ where: { business: market } }),
      this.prisma.claim.count({
        where: { business: market, status: 'PENDING' },
      }),
      this.prisma.report.count({ where: { status: 'PENDING' } }),
      this.prisma.photo.count({
        where: { business: market, status: 'PENDING' },
      }),
    ]);

    const businessesByStatus = Object.fromEntries(
      Object.values(BusinessStatus).map((status) => [status, 0]),
    ) as Record<BusinessStatus, number>;
    for (const group of statusGroups) {
      businessesByStatus[group.status] = group._count._all;
    }

    return {
      reviewDays,
      topAreas,
      publishedRatings: ratings.map(({ rating, _count }) => ({
        rating,
        count: _count._all,
      })),
      businessesByStatus,
      totalUsers,
      totalReviews,
      pendingClaimsCount,
      openReportsCount,
      photosPendingCount,
    };
  }
}
