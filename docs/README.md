# Biznes documentation

Start with the [installation and sign-in guide](../README.md). The pnpm workspace contains the Next.js web client, NestJS API and shared Prisma, Zod and tooling packages.

## Where to start

| Task                  | Route                 | What to expect                                             |
| --------------------- | --------------------- | ---------------------------------------------------------- |
| Find a business       | `/` or `/search`      | Search suggestions, city filters and mapped results        |
| Save a recommendation | `/account`            | Daily picks, favourites and contribution counts            |
| Manage a listing      | `/account/businesses` | Listing search, review replies and editing shortcuts       |
| Moderate content      | `/admin`              | City rankings, ratings, publication status and work queues |

The numbered guides describe the implementation. The original design briefs and progress log preserve earlier decisions. Follow the [current frontend guide](07-frontend.md) and [operations guide](13-devops-deployment.md) where earlier phases differ.

## Documentation map

- [`01-product-overview.md`](01-product-overview.md): product scope, geography model, category tree, feature list.
- [`03-tech-stack.md`](03-tech-stack.md): full technology stack and why, across backend, frontend, and shared packages.
- [`04-database.md`](04-database.md): full Prisma schema and the raw PostGIS/full-text SQL migration.
- [`05-backend.md`](05-backend.md): NestJS module layout, validation, response envelope, security bootstrap.
- [`06-api-endpoints.md`](06-api-endpoints.md): full public API endpoint catalog and response shapes.
- [`07-frontend.md`](07-frontend.md): Next.js App Router structure, design system, data layers, and i18n.
- [`08-maps-location.md`](08-maps-location.md): `GeoService`, geocoding, distance/radius SQL.
- [`09-search-discovery.md`](09-search-discovery.md): search query params, relevance/rating scoring, homepage discovery blocks.
- [`10-auth-roles.md`](10-auth-roles.md): roles, JWT/refresh-token design, auth endpoints, guards.
- [`11-reviews-trust-safety.md`](11-reviews-trust-safety.md): reviews, photo uploads, favourites, helpful votes, reports, OAuth.
- [`12-admin-panel.md`](12-admin-panel.md): admin/moderation roles, claims/reports/content/business/user/taxonomy endpoints.
- [`13-devops-deployment.md`](13-devops-deployment.md): local stack, env vars, Google Maps/storage provisioning, observability, test isolation, production deploy + runbook.
- [`14-build-roadmap.md`](14-build-roadmap.md): one-page phase timeline and Phase 10 launch infra decisions.
- [`15-conventions.md`](15-conventions.md): coding and architecture conventions.
- [`16-ai-prompts.md`](16-ai-prompts.md): phase-by-phase build prompts for AI-assisted development.
- [Original design brief](17-design-overhaul.md) and [UI roadmap](18-yelp-ui-roadmap.md) for historical context.
- [`PROGRESS.md`](PROGRESS.md): current phase status and verified versions.
