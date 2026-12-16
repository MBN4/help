import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { GeoService } from '../src/modules/geo/geo.service';

describe('Geo / PostGIS ST_DWithin (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let geoService: GeoService;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
    prisma = app.get(PrismaService);
    geoService = app.get(GeoService);
  });

  afterAll(async () => {
    await app.close();
  });

  it('finds the nearest seeded business within a small radius', async () => {
    const karahi = await prisma.business.findUniqueOrThrow({
      where: { slug: 'fort-road-karahi' },
    });

    const ids = await geoService.findBusinessIdsNear(31.587, 74.312, 500);

    expect(ids[0]).toBe(karahi.id);
  });

  it('widens the radius to pick up a second nearby seeded business, nearest first', async () => {
    const karahi = await prisma.business.findUniqueOrThrow({
      where: { slug: 'fort-road-karahi' },
    });
    const bbq = await prisma.business.findUniqueOrThrow({
      where: { slug: 'gawalmandi-bbq' },
    });

    const ids = await geoService.findBusinessIdsNear(31.587, 74.312, 5000);

    expect(ids).toContain(karahi.id);
    expect(ids).toContain(bbq.id);
    expect(ids.indexOf(karahi.id)).toBeLessThan(ids.indexOf(bbq.id));
  });

  it('excludes businesses outside the radius', async () => {
    // Gilgit: no seeded business is anywhere near this point.
    const ids = await geoService.findBusinessIdsNear(35.9208, 74.3144, 5000);

    expect(ids).toEqual([]);
  });
});
