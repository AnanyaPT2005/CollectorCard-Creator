import { db } from "./db";
import type { Collection } from "../types/card";

// Finds a collection by name, or creates it if it doesn't exist yet
export async function getOrCreateCollection(name: string): Promise<Collection | undefined> {
  const clean = name.trim();
  if (!clean) return undefined;

  const all = await db.collections.toArray();
  const existing = all.find(c => c.name.toLowerCase() === clean.toLowerCase());
  if (existing) return existing;

  const col: Collection = { id: crypto.randomUUID(), name: clean, createdAt: Date.now() };
  await db.collections.add(col);
  return col;
}