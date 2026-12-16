# Biznes

Biznes helps people in Pakistan find local businesses, read reviews, save places and contact owners. Owners manage listings and answer reviews. Moderators and administrators handle claims, reports and content.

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
