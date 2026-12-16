/**
 * Applies pending migrations. Used by `pnpm db:migrate` and by the Vercel build, so every
 * deployment (production, and each preview with its own Neon branch) runs on an up-to-date schema.
 * Migrations must stay backward compatible for one release (see docs/design.md).
 */
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { fileURLToPath } from "node:url";
import postgres from "postgres";

// Prefer the direct (unpooled) connection for DDL; Neon's integration provides both.
const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;

if (!url) {
  if (process.env.VERCEL) {
    console.error(
      "db: DATABASE_URL is missing on Vercel. Connect the Neon database to this project.",
    );
    process.exit(1);
  }
  console.log("db: no DATABASE_URL, skipping migrations");
  process.exit(0);
}

const client = postgres(url, { max: 1, onnotice: () => {} });
try {
  await migrate(drizzle({ client }), {
    migrationsFolder: fileURLToPath(new URL("../drizzle", import.meta.url)),
  });
  console.log("db: migrations applied");
} finally {
  await client.end();
}
