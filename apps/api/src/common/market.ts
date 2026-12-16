import type { PrismaService } from '../prisma/prisma.service';
import { AppException } from './exceptions/app.exception';

export const citySlug = 'lahore';
export const foodSlug = 'food-dining';
export const foodCategory = {
  parent: { slug: foodSlug },
  slug: { not: 'catering' },
};
export const market = { city: { slug: citySlug }, category: foodCategory };

export async function validateMarket(
  db: PrismaService,
  input: {
    categoryId?: string;
    cityId?: string;
    provinceId?: string;
    areaId?: string | null;
  },
) {
  if (
    input.categoryId !== undefined &&
    !(await db.category.findFirst({
      where: { id: input.categoryId, ...foodCategory },
    }))
  )
    throw new AppException(400, 'VALIDATION_ERROR', 'Choose a food category.');
  if (
    (input.cityId || input.provinceId || input.areaId) &&
    !(await db.city.findFirst({
      where: {
        slug: citySlug,
        id: input.cityId,
        provinceId: input.provinceId,
        areas: input.areaId ? { some: { id: input.areaId } } : undefined,
      },
    }))
  )
    throw new AppException(
      400,
      'VALIDATION_ERROR',
      'Choose Lahore and a matching area.',
    );
}
