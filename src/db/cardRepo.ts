import { db } from "./db";
import type { Card } from "../types/card";

export async function nextCardNumber(collectionId: string): Promise<number> {
  const cards = await db.cards.where("collectionId").equals(collectionId).toArray();
  return cards.length ? Math.max(...cards.map(c => c.number ?? 0)) + 1 : 1;
}

export async function saveCard(card: Card) {
  const now = Date.now();
  if (card.collectionId && card.number == null) {
    card.number = await nextCardNumber(card.collectionId);
  }
  await db.cards.put({ ...card, updatedAt: now });
}

export function newCard(): Card {
  const now = Date.now();
  return {
    id: crypto.randomUUID(),
    name: "Untitled",
    rarity: 3,
    templateId: "default",
    createdAt: now,
    updatedAt: now,
  };
}

export const duplicateCard = async (id: string) => {
  const c = await db.cards.get(id);
  if (!c) return;
  await db.cards.add({
    ...c,
    id: crypto.randomUUID(),
    name: `${c.name} (copy)`,
    number: undefined, // gets a fresh number on save
    createdAt: Date.now(),
    updatedAt: Date.now(),
  });
};

export const deleteCard = (id: string) => db.cards.delete(id);