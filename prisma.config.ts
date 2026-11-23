import "dotenv/config";
import { defineConfig } from "prisma/config";

// Production/migrations must always use a real DIRECT_URL.
// The fallback exists only so `prisma generate` works in an unconfigured checkout.
const directUrl =
  process.env.DIRECT_URL?.trim() ||
  "postgresql://placeholder:placeholder@127.0.0.1:5432/storescan?schema=public";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: { url: directUrl },
});
