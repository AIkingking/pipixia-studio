import { eq } from "drizzle-orm";
import { db, pool } from "@/db";
import { niches } from "@/db/schema";
import { DEFAULT_NICHES } from "./default-niches";

async function main() {
  for (const n of DEFAULT_NICHES) {
    if (!n.slug) continue;
    await db
      .update(niches)
      .set({
        name: n.name,
        description: n.description,
        scriptInstructions: n.scriptInstructions,
        tone: n.tone,
        language: n.language,
      })
      .where(eq(niches.slug, n.slug));
    console.log("updated", n.slug, "->", n.name);
  }
  await pool.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
