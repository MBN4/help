# Database

PostgreSQL via `postgis/postgis:16-3.4`, accessed through Prisma from `@biznes/database`. PostGIS geography
columns and generated/full-text-search columns are **not** representable in Prisma's schema language, so they
are declared as `Unsupported(...)` (visible to Prisma's typing, ignored by `prisma migrate`) and created by a
hand-written raw SQL migration that runs after the initial Prisma migration.

## Current schema and migrations

The [Prisma schema](../packages/database/prisma/schema.prisma) and [ordered SQL migrations](../packages/database/prisma/migrations) are authoritative. Run `pnpm --filter @biznes/database exec prisma migrate deploy` against the intended database. The dashboard queries existing records and needs no extra tables.

The [demo seeder](../packages/database/prisma/seed.ts) requires three independent passwords. It hashes each new account with Argon2id. Additional sample reviewers receive random credentials. Existing account hashes are left alone. Never seed a live database.

## `BusinessService` (Phase 6)

Itemized services/menu items for a business, added for the business-owner listing editor:

```prisma
model BusinessService {
  id            String   @id @default(uuid())
  businessId    String
  business      Business @relation(fields: [businessId], references: [id], onDelete: Cascade)
  name          String
  description   String?
  priceInPaisa  Int?
  isAvailable   Boolean  @default(true)
  sortOrder     Int      @default(0)
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt

  @@index([businessId])
}
```

`Business` gained a `services BusinessService[]` relation. `priceInPaisa` is nullable = "price on request",
matching the existing PKR-as-paisa-integer convention (`formatPKR` in `@biznes/shared`) — never a separate
concept from `PriceTier` (the `$`/`$$`/`$$$` tier field, unrelated/unchanged). Public reads
(`GET /businesses/:slug`) only return `isAvailable: true` rows, ordered by `sortOrder`; the owner-only
`GET /businesses/:businessId/manage` endpoint returns all of them. Migration
`20260925061112_add_business_services` was generated with `prisma migrate dev --create-only` and manually
inspected per the gotcha below — Prisma tried to add 4 spurious `DROP INDEX` statements against the
raw-SQL-managed GIST/GIN/trigram indexes plus an `ALTER COLUMN "searchVector" DROP DEFAULT`, all stripped
before applying; the final migration is only `CREATE TABLE "BusinessService"` + its index + FK.

**Gotcha for every future migration touching `Business`/`City`**: `prisma migrate dev --create-only` diffs
the _declared_ schema (where `location`/`centroid`/`searchVector` are just bare `Unsupported` columns)
against the _actual_ database (which also has the GIST/GIN/trigram indexes and the `STORED` generation
expression from the Phase 1 raw-SQL migration). Prisma sees those as drift it should undo and will happily
generate `DROP INDEX`/`ALTER COLUMN ... DROP DEFAULT` statements for them. **Always inspect a freshly
generated migration touching either table and delete anything targeting those indexes or `searchVector`
before applying it** — this happened when adding `featured` and the auto-generated SQL had to be stripped
down to just the one `ADD COLUMN`.

Rationale for the Redis-backed refresh token store instead of a `RefreshToken` table: rotation on every use
means the table would churn heavily and add nothing durability-wise beyond what the access-token / login
history already gives us. See [`10-auth-roles.md`](10-auth-roles.md).

## Raw SQL migration: `postgis_and_indexes`

Prisma names migration folders `<timestamp>_<name>` and applies them in that order, so the folder is named
`<timestamp>_postgis_and_indexes` (e.g. `20260918095200_postgis_and_indexes`) rather than the literal
`0001_postgis_and_indexes` — a plain `0001_` prefix would sort before the initial `<timestamp>_init`
migration and fail to apply. Created with `prisma migrate dev --create-only` immediately after the initial
Prisma-generated migration, because Prisma cannot express PostGIS types or generated columns:

```sql
-- Extensions
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- "location"/"centroid"/"searchVector" columns already exist as plain columns: Prisma's initial
-- migration includes DDL for Unsupported() fields too (it only excludes them from the generated client),
-- so the columns from schema.prisma already exist at this point.

-- GIST spatial indexes
CREATE INDEX "business_location_gist" ON "Business" USING GIST ("location");
CREATE INDEX "city_centroid_gist" ON "City" USING GIST ("centroid");

-- Replace the plain "searchVector" column with a STORED generated column + GIN index
ALTER TABLE "Business" DROP COLUMN "searchVector";
ALTER TABLE "Business" ADD COLUMN "searchVector" tsvector
  GENERATED ALWAYS AS (
    to_tsvector('english', coalesce("name", '') || ' ' || coalesce("description", ''))
  ) STORED;

CREATE INDEX "business_search_vector_gin" ON "Business" USING GIN ("searchVector");

-- Trigram index for fuzzy name search / autocomplete
CREATE INDEX "business_name_trgm" ON "Business" USING GIN ("name" gin_trgm_ops);
```

Notes:

- Declaring `location`/`centroid`/`searchVector` as `Unsupported(...)` in `schema.prisma` only excludes them
  from the generated Prisma Client — Prisma still emits `CREATE TABLE`/`ALTER TABLE` DDL for them in the
  initial migration using the exact type string given. This migration therefore only adds indexes for
  `location`/`centroid`, and has to `DROP`/re-`ADD` `searchVector` to turn it from a plain column into a
  `STORED` generated one.
- `location` and `centroid` are nullable at the DB level; application code must always write them together
  with the row (there is no default centroid). Writes go through `$executeRaw`/`$queryRaw` using
  `ST_SetSRID(ST_MakePoint(lng, lat), 4326)::geography` since Prisma's client cannot construct or bind
  `Unsupported` columns directly.
- Proximity search uses `ST_DWithin(location, ST_SetSRID(ST_MakePoint($lng, $lat), 4326)::geography, $meters)`,
  which the GIST index accelerates.
- `searchVector` is a `STORED` generated column — never written by the app, only queried
  (`searchVector @@ to_tsquery(...)` / `plainto_tsquery(...)`).
