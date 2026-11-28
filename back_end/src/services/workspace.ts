import { db } from "../db/index.js";
import { workspaces } from "../db/schema.js";

export async function createWorkspace(name: string, slug: string, ownerId: string) {
  return await db.insert(workspaces).values({
    name,
    slug,
    ownerId,
  }).returning();
}
