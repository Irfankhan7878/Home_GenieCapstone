import { defineConfig } from "drizzle-kit";
import * as dotenv from "dotenv";

// Load from .dev.vars or .env for local CLI commands like db:generate / db:push
dotenv.config({ path: ".dev.vars" });
dotenv.config({ path: ".env" });

export default defineConfig({
  schema: "./src/db/schema/index.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL || "",
  },
  verbose: true,
  strict: true,
});
