import { Injectable } from '@nestjs/common';
import { BusinessStatus } from '@biznes/database';
import type { AdminDashboard } from '@biznes/shared';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class AdminDashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async getDashboard(): Promise<AdminDashboard> {
    const [
      ratings,
      topCities,
      statusGroups,
      totalUsers,
      totalReviews,
      pendingClaimsCount,
      openReportsCount,
      photosPendingCount,
    ] = await Promise.all([
      this.prisma.review.groupBy({
        by: ['rating'],
        where: { status: 'PUBLISHED' },
        _count: { _all: true },
      }),
      this.prisma.$queryRaw<AdminDashboard['topCities']>`
        SELECT c.name, c.slug, COUNT(*)::int AS count
        FROM "Business" b JOIN "City" c ON c.id = b."cityId"
        WHERE b.status = 'PUBLISHED' AND b."deletedAt" IS NULL
        GROUP BY c.id, c.name, c.slug
        ORDER BY count DESC, c.name ASC LIMIT 5
      `,
      this.prisma.business.groupBy({
        by: ['status'],
        where: { deletedAt: null },
        _count: { _all: true },
      }),
      this.prisma.user.count(),
      this.prisma.review.count(),
      this.prisma.claim.count({ where: { status: 'PENDING' } }),
      this.prisma.report.count({ where: { status: 'PENDING' } }),
      this.prisma.photo.count({ where: { status: 'PENDING' } }),
    ]);

    const businessesByStatus = Object.fromEntries(
      Object.values(BusinessStatus).map((status) => [status, 0]),
    ) as Record<BusinessStatus, number>;
    for (const group of statusGroups) {
      businessesByStatus[group.status] = group._count._all;
    }

    return {
      topCities,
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
