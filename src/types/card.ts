export type Rarity = 3 | 4 | 5; // star count

export interface Card {
  id: string;
  name: string;
  rarity: Rarity;
  number?: number;          // order within the collection
  collectionId?: string;
  templateId: string;
  artAssetId?: string;      // main card image
  description?: string;     // optional
  flavourText?: string;     // optional
  labels?: { left?: string; right?: string };  // optional, free text
  artistName?: string;
  creatorName?: string;     // shown as watermark
  year?: number;
  createdAt: number;
  updatedAt: number;
}

export interface Collection {
  id: string;
  name: string;
  description?: string;
  logoAssetId?: string;     // uploaded logo (preferred over name)
  createdAt: number;
}

export interface Asset {
  id: string;
  name: string;
  blob: Blob;
  mimeType: string;
  createdAt: number;
}

export interface Setting {
  key: string;
  value: unknown;
}