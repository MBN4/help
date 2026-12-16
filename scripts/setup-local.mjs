import { randomBytes } from 'node:crypto';
import { existsSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const secret = () => randomBytes(32).toString('hex');
const db = secret();
const storage = secret();
const revalidate = secret();
const databaseUrl = `postgresql://biznes:${db}@localhost:5544/biznes`;
const files = {
  '.env': {
    POSTGRES_USER: 'biznes',
    POSTGRES_DB: 'biznes',
    POSTGRES_PASSWORD: db,
    MINIO_ROOT_USER: 'biznes',
    MINIO_ROOT_PASSWORD: storage,
  },
  'apps/api/.env': {
    DATABASE_URL: databaseUrl,
    REDIS_URL: 'redis://localhost:6390',
    JWT_SECRET: secret(),
    JWT_REFRESH_SECRET: secret(),
    WEB_ORIGIN: 'http://localhost:3000',
    REVALIDATE_SECRET: revalidate,
    S3_ENDPOINT: 'http://localhost:9102',
    S3_ACCESS_KEY_ID: 'biznes',
    S3_SECRET_ACCESS_KEY: storage,
    S3_BUCKET: 'biznes-photos',
    S3_PUBLIC_URL_BASE: 'http://localhost:9102/biznes-photos',
  },
  'apps/web/.env.local': {
    NEXT_PUBLIC_API_URL: 'http://localhost:4000/api/v1',
    NEXT_PUBLIC_SITE_URL: 'http://localhost:3000',
    WEB_ORIGIN: 'http://localhost:3000',
    REVALIDATE_SECRET: revalidate,
    NEXT_PUBLIC_S3_PUBLIC_HOST: 'localhost:9102',
  },
  'packages/database/.env': {
    DATABASE_URL: databaseUrl,
    SEED_ADMIN_PASSWORD: secret(),
    SEED_OWNER_PASSWORD: secret(),
    SEED_CUSTOMER_PASSWORD: secret(),
  },
};
const path = (name) => fileURLToPath(new URL('../' + name, import.meta.url));
if (Object.keys(files).some((name) => existsSync(path(name)))) {
  throw new Error(
    'Local configuration already exists. No files were changed. See docs/13-devops-deployment.md.',
  );
}
for (const [name, values] of Object.entries(files)) {
  writeFileSync(
    path(name),
    Object.entries(values)
      .map(([key, value]) => key + '=' + value + '\n')
      .join(''),
    { flag: 'wx', mode: 0o600 },
  );
}
console.log(
  'Local configuration created. Demo sign-in values are in packages/database/.env.',
);
