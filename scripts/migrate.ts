import { ensureDbInitialized } from "../src/db";

async function main() {
  console.log("🚀 Running NEXORA PostgreSQL migrations...");
  await ensureDbInitialized();
  console.log("✅ All 11 tables and indexes are verified and up to date.");
  process.exit(0);
}

main().catch((err) => {
  console.error("❌ Migration failed:", err);
  process.exit(1);
});
