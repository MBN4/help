# Biznes

Biznes helps people find restaurants, cafés, street food and other food places in Lahore, read reviews, save places and contact owners. Owners manage listings and answer reviews. Moderators and administrators handle claims, reports and content.

## Lahore food guide

Search by dish, food category or Lahore area. The local seed provides nine example listings across eight areas. These are fictional demos with sample reviews and illustrations. Keep them out of production. Existing records outside Lahore or outside the food categories stay in the database and are excluded from discovery. CSV imports require Lahore and a direct child of Food & Dining other than Catering.

## Customer profiles and ratings

Open [Edit profile](http://localhost:3000/account/edit) to change your public name, photo or bio. Phone numbers are private. Select either half of a star or use arrow keys to rate from 0.5 to 5. Overall and category scores use the same scale.

For an existing installation, run `pnpm --filter @biznes/database exec prisma migrate deploy` and `pnpm --filter @biznes/database db:generate` before starting the updated app. The migration preserves whole-star reviews.

## Adding a restaurant during a visit

1. Sign in as an administrator and open [Add restaurant](http://localhost:3000/admin/businesses/new) from the dashboard or Businesses page. Search for the branch first to avoid duplicates.
2. Enter its name, food category and address. Choose a Lahore area, add the cuisine and signature dishes in the public description, and record the price range and public contact details. For a missing area, add it under Admin → Taxonomy.
3. At the restaurant, use **Use my location** and check the pin. GPS needs HTTPS or localhost and browser permission. You can also type coordinates or leave both fields blank.
4. Choose **Save draft and continue**. The listing stays pending and unclaimed. Add restaurant photos with permission, menu items with prices in PKR, hours and amenities. Save each section before leaving. Resume a pending listing from Businesses → View detail.
5. Select **Publish restaurant** when ready, then **View public listing** to check it. Publication does not mark the restaurant as verified or assign ownership. Owners can claim published listings through the existing claims process.

## Start a fresh local workspace

Use Node.js 22, pnpm 9.15.0 and Docker Compose v2. Run these commands from the repository root on a fresh checkout with new local database and storage volumes.

```bash
pnpm install --frozen-lockfile
node scripts/setup-local.mjs
docker compose up -d
docker compose exec -T postgres sh -c 'pg_isready -U "$POSTGRES_USER" -d "$POSTGRES_DB"'
pnpm --filter @biznes/database db:generate
pnpm --filter @biznes/database exec prisma migrate deploy
pnpm --filter @biznes/database --filter @biznes/shared build
pnpm --filter @biznes/database db:seed
pnpm dev
```

Wait for PostgreSQL to accept connections before running migrations. For an existing installation, retain the existing secrets and volumes. See the [operations guide](docs/13-devops-deployment.md) before changing credentials. Ordinary restarts only need `docker compose up -d` and `pnpm dev`.

Open [Biznes](http://localhost:3000) or check [API health](http://localhost:4000/api/v1/health). Database, Redis and object storage should all report up.

## Local sign-in

The setup script generates independent random passwords and writes them to the ignored file `packages/database/.env`. Open it locally to look up the key for your account. Never paste it into Git, a screenshot or a support ticket.

| Demo account       | Local password key       | Destination                                                    |
| ------------------ | ------------------------ | -------------------------------------------------------------- |
| customer@biznes.pk | `SEED_CUSTOMER_PASSWORD` | [Personal picks](http://localhost:3000/account)                |
| owner@biznes.pk    | `SEED_OWNER_PASSWORD`    | [Business dashboard](http://localhost:3000/account/businesses) |
| admin@biznes.pk    | `SEED_ADMIN_PASSWORD`    | [Admin dashboard](http://localhost:3000/admin)                 |

Use [Sign in](http://localhost:3000/login) to switch accounts. Separate browser profiles keep sessions independent. Demo seeding creates accounts only on first insertion. Changing a file alone does not rotate an existing password.

## Verify changes

```bash
pnpm lint
pnpm typecheck
pnpm --filter @biznes/api run test --runInBand
pnpm --filter @biznes/shared run test --runInBand
pnpm --filter @biznes/web exec playwright install chromium
E2E_SKIP_RESET=1 pnpm --filter @biznes/web exec playwright test home.spec.ts owner-dashboard.spec.ts dashboard-discovery.spec.ts --workers=1
```

Browser checks require the running local stack and demo data. Some integration tests require the PostgreSQL client. **The full integration suites reset the database and clear Redis by default.** Use an isolated, disposable stack. Never point tests at production.

See the [documentation index](docs/README.md), [API reference](docs/06-api-endpoints.md), [authentication guide](docs/10-auth-roles.md), [deployment runbook](docs/13-devops-deployment.md) and [release history](docs/PROGRESS.md).
