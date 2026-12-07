import Dexie, { type Table } from "dexie";
import type { Card, Collection, Asset, Setting } from "../types/card";

class CardDB extends Dexie {
  cards!: Table<Card, string>;
  collections!: Table<Collection, string>;
  assets!: Table<Asset, string>;
  settings!: Table<Setting, string>;

  constructor() {
    super("CardCreatorDB");
    this.version(1).stores({
      cards: "id, name, rarity, collectionId, [collectionId+number], createdAt, updatedAt",
      collections: "id, name, createdAt",
      assets: "id, createdAt",
      settings: "key",
    });
  }
}

export const db = new CardDB();