import { randomBytes } from 'node:crypto';
import { hash } from '@node-rs/argon2';
import {
  BusinessStatus,
  DayOfWeek,
  PriceTier,
  PrismaClient,
  ReviewStatus,
  Role,
} from '@prisma/client';

import {
  EXTRA_AREAS,
  EXTRA_BUSINESSES,
  EXTRA_CUSTOMERS,
  HOURS_PRESETS,
  extraReviewText,
} from './seed-lahore-more';

const prisma = new PrismaClient();

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

interface CitySeed {
  name: string;
  lat: number;
  lng: number;
  areas: string[];
}

interface ProvinceSeed {
  name: string;
  cities: CitySeed[];
}

const PROVINCES: ProvinceSeed[] = [
  {
    name: 'Punjab',
    cities: [
      {
        name: 'Lahore',
        lat: 31.5204,
        lng: 74.3587,
        areas: [
          'Gulberg',
          'DHA Lahore',
          'Johar Town',
          'Model Town',
          'Fort Road',
          'Gawalmandi',
          'Anarkali',
          'Liberty Market',
          ...EXTRA_AREAS,
        ],
      },
    ],
  },
];
const CATEGORY_TREE: { name: string; icon: string; children: string[] }[] = [
  {
    name: 'Food & Dining',
    icon: 'utensils',
    children: [
      'Restaurants',
      'Cafes & Coffee',
      'Fast Food',
      'Bakeries & Sweets',
      'Street Food',
      'BBQ',
      'Breakfast',
      'Desserts',
    ],
  },
];
const FEATURES = [
  'Free WiFi',
  'Parking Available',
  'Home Delivery',
  'Card Payment Accepted',
  'Cash on Delivery',
  'Outdoor Seating',
  'Family Section',
  'Air Conditioned',
  'Wheelchair Accessible',
  'Open 24 Hours',
  'Takes Reservations',
  'Halal Certified',
];

async function seedCategories(): Promise<Map<string, string>> {
  const leafIdByName = new Map<string, string>();

  for (const [index, top] of CATEGORY_TREE.entries()) {
    const parent = await prisma.category.upsert({
      where: { slug: slugify(top.name) },
      update: {},
      create: {
        name: top.name,
        slug: slugify(top.name),
        icon: top.icon,
        order: index,
      },
    });

    for (const [childIndex, childName] of top.children.entries()) {
      const child = await prisma.category.upsert({
        where: { slug: slugify(childName) },
        update: {},
        create: {
          name: childName,
          slug: slugify(childName),
          parentId: parent.id,
          order: childIndex,
        },
      });
      leafIdByName.set(childName, child.id);
    }
  }

  return leafIdByName;
}

async function seedFeatures(): Promise<Map<string, string>> {
  const idByName = new Map<string, string>();
  for (const name of FEATURES) {
    const feature = await prisma.feature.upsert({
      where: { slug: slugify(name) },
      update: {},
      create: { name, slug: slugify(name) },
    });
    idByName.set(name, feature.id);
  }
  return idByName;
}

interface CityRecord {
  id: string;
  provinceId: string;
}

async function seedGeography(): Promise<{
  cityByName: Map<string, CityRecord>;
  areaByKey: Map<string, string>;
}> {
  const cityByName = new Map<string, CityRecord>();
  const areaByKey = new Map<string, string>();

  for (const provinceSeed of PROVINCES) {
    const province = await prisma.province.upsert({
      where: { slug: slugify(provinceSeed.name) },
      update: {},
      create: { name: provinceSeed.name, slug: slugify(provinceSeed.name) },
    });

    for (const citySeed of provinceSeed.cities) {
      const city = await prisma.city.upsert({
        where: { slug: slugify(citySeed.name) },
        update: {},
        create: {
          name: citySeed.name,
          slug: slugify(citySeed.name),
          provinceId: province.id,
        },
      });
      await prisma.$executeRaw`
        UPDATE "City"
        SET "centroid" = ST_SetSRID(ST_MakePoint(${citySeed.lng}, ${citySeed.lat}), 4326)::geography
        WHERE "id" = ${city.id}
      `;
      cityByName.set(citySeed.name, { id: city.id, provinceId: province.id });

      for (const areaName of citySeed.areas) {
        const area = await prisma.area.upsert({
          where: { cityId_slug: { cityId: city.id, slug: slugify(areaName) } },
          update: {},
          create: { name: areaName, slug: slugify(areaName), cityId: city.id },
        });
        areaByKey.set(`${citySeed.name}:${areaName}`, area.id);
      }
    }
  }

  return { cityByName, areaByKey };
}

interface SeededUsers {
  admin: { id: string };
  owner: { id: string };
  customers: { id: string }[];
}

async function seedUsers(): Promise<SeededUsers> {
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  const ownerPassword = process.env.SEED_OWNER_PASSWORD;
  const customerPassword = process.env.SEED_CUSTOMER_PASSWORD;
  if (
    !adminPassword ||
    !ownerPassword ||
    !customerPassword ||
    [adminPassword, ownerPassword, customerPassword].some(
      (value) => value.length < 16,
    ) ||
    new Set([adminPassword, ownerPassword, customerPassword]).size !== 3
  ) {
    throw new Error(
      'Set three distinct seed passwords of at least 16 characters in packages/database/.env.',
    );
  }

  const admin = await prisma.user.upsert({
    where: { email: 'admin@biznes.pk' },
    update: {},
    create: {
      email: 'admin@biznes.pk',
      name: 'Biznes Admin',
      passwordHash: await hash(adminPassword),
      role: Role.ADMIN,
      emailVerifiedAt: new Date(),
    },
  });

  const owner = await prisma.user.upsert({
    where: { email: 'owner@biznes.pk' },
    update: {},
    create: {
      email: 'owner@biznes.pk',
      name: 'Bilal Ahmed',
      phone: '+923001234567',
      passwordHash: await hash(ownerPassword),
      role: Role.BUSINESS_OWNER,
      emailVerifiedAt: new Date(),
    },
  });

  const customerSeeds = [
    {
      email: 'customer@biznes.pk',
      name: 'Ayesha Raza',
      phone: '+923011234567',
    },
    {
      email: 'customer2@biznes.pk',
      name: 'Hamza Sheikh',
      phone: '+923021234567',
    },
    {
      email: 'customer3@biznes.pk',
      name: 'Fatima Malik',
      phone: '+923031234567',
    },
    {
      email: 'customer4@biznes.pk',
      name: 'Usman Tariq',
      phone: '+923041234567',
    },
    {
      email: 'customer5@biznes.pk',
      name: 'Sana Iqbal',
      phone: '+923051234567',
    },
    ...EXTRA_CUSTOMERS,
  ];

  const customers: { id: string }[] = [];
  for (const seed of customerSeeds) {
    const customer = await prisma.user.upsert({
      where: { email: seed.email },
      update: {},
      create: {
        email: seed.email,
        name: seed.name,
        phone: seed.phone,
        passwordHash: await hash(
          seed.email === 'customer@biznes.pk'
            ? customerPassword
            : randomBytes(32).toString('hex'),
        ),
        role: Role.CUSTOMER,
        emailVerifiedAt: new Date(),
      },
    });
    customers.push(customer);
  }

  return { admin, owner, customers };
}

interface DemoBusinessSeed {
  name: string;
  categoryName: string;
  cityName: string;
  areaName: string;
  lat: number;
  lng: number;
  addressLine: string;
  phone?: string;
  priceTier: PriceTier;
  description: string;
  features: string[];
  featured?: boolean;
  /** Applied to every day of the week; omit for the default 09:00-22:00 (14:30 open on Friday) pattern. */
  hoursOverride?: { opensAt: string; closesAt: string; isClosed: boolean };
}

const DEMO_BUSINESSES: DemoBusinessSeed[] = [
  {
    name: 'Lahore Fort Cafe',
    categoryName: 'Cafes & Coffee',
    cityName: 'Lahore',
    areaName: 'Gulberg',
    lat: 31.5497,
    lng: 74.3436,
    addressLine: 'MM Alam Road, Gulberg III, Lahore',
    phone: '+924235678901',
    priceTier: PriceTier.THREE,
    description: 'Cozy cafe with specialty coffee, pastries, and free WiFi.',
    features: [
      'Free WiFi',
      'Outdoor Seating',
      'Card Payment Accepted',
      'Takes Reservations',
    ],
    featured: true,
  },
  {
    name: 'Fort Road Karahi',
    categoryName: 'Restaurants',
    cityName: 'Lahore',
    areaName: 'Fort Road',
    lat: 31.587,
    lng: 74.312,
    addressLine: 'Fort Road, Lahore',
    description:
      'Chicken karahi with fresh ginger, green chillies and hot tandoori naan.',
    features: ['Outdoor Seating'],
    featured: true,
    priceTier: PriceTier.TWO,
  },
  {
    name: 'Gawalmandi BBQ',
    categoryName: 'BBQ',
    cityName: 'Lahore',
    areaName: 'Gawalmandi',
    lat: 31.577,
    lng: 74.317,
    addressLine: 'Gawalmandi, Lahore',
    description:
      'Charcoal grilled seekh kebabs, chicken tikka and mint chutney.',
    features: ['Home Delivery', 'Family Section'],
    featured: true,
    priceTier: PriceTier.TWO,
  },
  {
    name: 'Anarkali Nashta',
    categoryName: 'Breakfast',
    cityName: 'Lahore',
    areaName: 'Anarkali',
    lat: 31.569,
    lng: 74.31,
    addressLine: 'Anarkali, Lahore',
    description: 'Halwa puri with spicy chana and a glass of sweet lassi.',
    features: ['Outdoor Seating'],
    featured: false,
    priceTier: PriceTier.ONE,
  },
  {
    name: 'Johar Town Burgers',
    categoryName: 'Fast Food',
    cityName: 'Lahore',
    areaName: 'Johar Town',
    lat: 31.47,
    lng: 74.27,
    addressLine: 'Johar Town, Lahore',
    description: 'Smash burgers with crispy fries and house sauce.',
    features: ['Home Delivery', 'Family Section'],
    featured: false,
    priceTier: PriceTier.TWO,
  },
  {
    name: 'Gulberg Bakehouse',
    categoryName: 'Bakeries & Sweets',
    cityName: 'Lahore',
    areaName: 'Gulberg',
    lat: 31.52,
    lng: 74.35,
    addressLine: 'Gulberg, Lahore',
    description:
      'Fresh breads, flaky pastries and buttery biscuits baked daily.',
    features: ['Outdoor Seating'],
    featured: false,
    priceTier: PriceTier.TWO,
  },
  {
    name: 'Liberty Falooda',
    categoryName: 'Desserts',
    cityName: 'Lahore',
    areaName: 'Liberty Market',
    lat: 31.51,
    lng: 74.345,
    addressLine: 'Liberty Market, Lahore',
    description: 'Rose falooda, kulfi and seasonal fruit ice cream.',
    features: ['Home Delivery', 'Family Section'],
    featured: false,
    priceTier: PriceTier.ONE,
  },
  {
    name: 'Model Town Chai',
    categoryName: 'Street Food',
    cityName: 'Lahore',
    areaName: 'Model Town',
    lat: 31.48,
    lng: 74.325,
    addressLine: 'Model Town, Lahore',
    description: 'Doodh patti chai, samosas and crispy pakoras.',
    features: ['Outdoor Seating'],
    featured: false,
    priceTier: PriceTier.ONE,
  },
  {
    name: 'DHA Biryani House',
    categoryName: 'Restaurants',
    cityName: 'Lahore',
    areaName: 'DHA Lahore',
    lat: 31.47,
    lng: 74.405,
    addressLine: 'DHA Lahore, Lahore',
    description:
      'Chicken dum biryani with fragrant basmati rice and cucumber raita.',
    features: ['Home Delivery', 'Family Section'],
    featured: true,
    priceTier: PriceTier.TWO,
  },
];
async function seedBusinesses(context: {
  categoryByName: Map<string, string>;
  featureByName: Map<string, string>;
  cityByName: Map<string, CityRecord>;
  areaByKey: Map<string, string>;
  owner: { id: string };
}): Promise<{ id: string; slug: string }[]> {
  const created: { id: string; slug: string }[] = [];

  for (const demo of DEMO_BUSINESSES) {
    const categoryId = context.categoryByName.get(demo.categoryName);
    const city = context.cityByName.get(demo.cityName);
    const areaId = context.areaByKey.get(`${demo.cityName}:${demo.areaName}`);
    if (!categoryId || !city || !areaId) {
      throw new Error(
        `Missing seed reference data for business "${demo.name}"`,
      );
    }

    const slug = slugify(demo.name);
    if (await prisma.business.findUnique({ where: { slug } })) continue;
    const business = await prisma.business.create({
      data: {
        name: demo.name,
        slug,
        description: demo.description,
        ownerId: context.owner.id,
        categoryId,
        provinceId: city.provinceId,
        cityId: city.id,
        areaId,
        addressLine: demo.addressLine,
        phone: demo.phone,
        priceTier: demo.priceTier,
        status: BusinessStatus.PUBLISHED,
        isVerified: slug === 'lahore-fort-cafe',
        featured: demo.featured ?? false,
      },
    });

    await prisma.$executeRaw`
      UPDATE "Business"
      SET "location" = ST_SetSRID(ST_MakePoint(${demo.lng}, ${demo.lat}), 4326)::geography
      WHERE "id" = ${business.id}
    `;

    for (const day of Object.values(DayOfWeek)) {
      const hours = demo.hoursOverride ?? {
        opensAt: day === DayOfWeek.FRIDAY ? '14:30' : '09:00',
        closesAt: '22:00',
        isClosed: false,
      };
      await prisma.businessHours.upsert({
        where: {
          businessId_dayOfWeek: { businessId: business.id, dayOfWeek: day },
        },
        update: hours,
        create: { businessId: business.id, dayOfWeek: day, ...hours },
      });
    }

    for (const featureName of demo.features) {
      const featureId = context.featureByName.get(featureName);
      if (!featureId) {
        continue;
      }
      await prisma.businessFeature.upsert({
        where: { businessId_featureId: { businessId: business.id, featureId } },
        update: {},
        create: { businessId: business.id, featureId },
      });
    }

    created.push({ id: business.id, slug: business.slug });
  }

  return created;
}

// Varied counts exercise the weighted rankings and minimum rating filters.
const REVIEW_RATINGS: Record<string, number[]> = {
  'lahore-fort-cafe': [5],
  'fort-road-karahi': [5, 4, 5, 5, 3],
  'gawalmandi-bbq': [5, 4, 5, 5],
  'anarkali-nashta': [5, 4, 5],
  'johar-town-burgers': [5, 4],
  'gulberg-bakehouse': [5, 4, 5, 5, 3],
  'liberty-falooda': [5, 4, 5, 5],
  'model-town-chai': [5, 4, 5],
  'dha-biryani-house': [5, 4],
};
function commentFor(rating: number): { title: string; body: string } {
  if (rating >= 5) {
    return {
      title: 'Excellent service',
      body: 'Great experience, highly recommend this place.',
    };
  }
  if (rating === 4) {
    return {
      title: 'Good value',
      body: 'Solid choice for the price, will come back again.',
    };
  }
  if (rating === 3) {
    return {
      title: 'Decent, could improve',
      body: 'An okay experience overall, nothing special.',
    };
  }
  return {
    title: 'Not satisfied',
    body: 'Service did not meet expectations this time.',
  };
}

async function seedReviewsAndPhotos(
  businesses: { id: string; slug: string }[],
  customers: { id: string }[],
): Promise<void> {
  for (const business of businesses) {
    const ratings = REVIEW_RATINGS[business.slug] ?? [];
    let firstReviewId: string | null = null;

    for (const [index, rating] of ratings.entries()) {
      const reviewer = customers[index];
      if (!reviewer) {
        continue;
      }
      const comment = commentFor(rating);
      const review = await prisma.review.upsert({
        where: {
          businessId_userId: { businessId: business.id, userId: reviewer.id },
        },
        update: { rating, title: comment.title, body: comment.body },
        create: {
          businessId: business.id,
          userId: reviewer.id,
          rating,
          title: comment.title,
          body: comment.body,
          status: ReviewStatus.PUBLISHED,
        },
      });
      if (index === 0) {
        firstReviewId = review.id;
      }
    }

    const galleryOwner = customers[0];
    if (galleryOwner) {
      await prisma.photo.upsert({
        where: { id: `photo-${business.slug}-gallery` },
        update: {},
        create: {
          id: `photo-${business.slug}-gallery`,
          businessId: business.id,
          userId: galleryOwner.id,
          url: `https://picsum.photos/seed/${business.slug}-gallery/640/480`,
          caption: 'Business photo',
        },
      });
    }

    if (firstReviewId && galleryOwner && business.slug === 'lahore-fort-cafe') {
      await prisma.photo.upsert({
        where: { id: `photo-${business.slug}-review` },
        update: {},
        create: {
          id: `photo-${business.slug}-review`,
          businessId: business.id,
          reviewId: firstReviewId,
          userId: galleryOwner.id,
          url: `https://picsum.photos/seed/${business.slug}-review/640/480`,
          caption: 'Photo shared by a customer',
        },
      });
    }
  }
}

const PRICE_TIERS = [
  PriceTier.ONE,
  PriceTier.TWO,
  PriceTier.THREE,
  PriceTier.FOUR,
] as const;

/** Extra Lahore listings (seed-lahore-more.ts). Reviews are spread over ~6 weeks so analytics have a shape. */
async function seedExtraBusinesses(context: {
  categoryByName: Map<string, string>;
  cityByName: Map<string, CityRecord>;
  areaByKey: Map<string, string>;
  owner: { id: string };
  customers: { id: string }[];
}): Promise<number> {
  const city = context.cityByName.get('Lahore');
  if (!city) throw new Error('Lahore must be seeded first');
  let createdCount = 0;
  for (const [n, demo] of EXTRA_BUSINESSES.entries()) {
    const slug = slugify(demo.name);
    if (await prisma.business.findUnique({ where: { slug } })) continue;
    const categoryId = context.categoryByName.get(demo.categoryName);
    const areaId = context.areaByKey.get(`Lahore:${demo.areaName}`);
    if (!categoryId || !areaId) {
      throw new Error(
        `Missing seed reference data for business "${demo.name}"`,
      );
    }
    const business = await prisma.business.create({
      data: {
        name: demo.name,
        slug,
        description: demo.description,
        ownerId: demo.owned ? context.owner.id : null,
        categoryId,
        provinceId: city.provinceId,
        cityId: city.id,
        areaId,
        addressLine: `${demo.areaName}, Lahore`,
        phone: `+9242${String(35000000 + n * 7919).slice(0, 8)}`,
        priceTier: PRICE_TIERS[demo.priceTier - 1],
        status: BusinessStatus.PUBLISHED,
        isVerified: demo.owned,
        featured: n % 9 === 0,
      },
    });
    await prisma.$executeRaw`
      UPDATE "Business"
      SET "location" = ST_SetSRID(ST_MakePoint(${demo.lng}, ${demo.lat}), 4326)::geography
      WHERE "id" = ${business.id}
    `;
    const hours = HOURS_PRESETS[demo.hours];
    await prisma.businessHours.createMany({
      data: Object.values(DayOfWeek).map((dayOfWeek) => ({
        businessId: business.id,
        dayOfWeek,
        ...hours,
        isClosed: false,
      })),
    });
    await prisma.photo.create({
      data: {
        id: `photo-${slug}-gallery`,
        businessId: business.id,
        userId: context.customers[0]!.id,
        url: `/food/${demo.image}.webp`,
        caption: 'Business photo',
      },
    });
    for (const [i, rating] of demo.ratings.entries()) {
      const reviewer = context.customers[(n + i) % context.customers.length];
      if (!reviewer) continue;
      const createdAt = new Date(
        Date.now() - (((n * 7 + i * 11) % 42) + 1) * 86400000,
      );
      await prisma.review.create({
        data: {
          businessId: business.id,
          userId: reviewer.id,
          rating,
          ...extraReviewText(rating, n + i),
          status: ReviewStatus.PUBLISHED,
          createdAt,
          updatedAt: createdAt,
        },
      });
    }
    createdCount++;
  }
  return createdCount;
}

async function main(): Promise<void> {
  if (process.env.NODE_ENV === 'production')
    throw new Error('Demo data cannot be seeded in production.');
  const { owner, customers } = await seedUsers();
  const categoryByName = await seedCategories();
  const featureByName = await seedFeatures();
  const { cityByName, areaByKey } = await seedGeography();

  const businesses = await seedBusinesses({
    categoryByName,
    featureByName,
    cityByName,
    areaByKey,
    owner,
  });
  await seedReviewsAndPhotos(businesses, customers);
  const extra = await seedExtraBusinesses({
    categoryByName,
    cityByName,
    areaByKey,
    owner,
    customers,
  });
  console.log(`Seeded ${businesses.length + extra} new businesses.`);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
