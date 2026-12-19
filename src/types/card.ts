export type Rarity = 1 | 2 | 3 | 4 | 5; // number of stars
export type Side = "front" | "back";

export interface Card {
  id: string;
  name: string;
  subtitle?: string;
  rarity: Rarity;
  number?: number;          // top-left card number
  collectionId?: string;
  templateId: string;
  artAssetId?: string;      // main card image
  artW?: number;            // original image width in px
  artH?: number;            // original image height in px
  artZoom?: number;         // 1 = fills the card
  artX?: number;            // 0-100, horizontal position
  artY?: number;            // 0-100, vertical position
  backAssetId?: string;     // back design for this card only
  description?: string;
  flavourText?: string;
  labels?: string[];        // up to 4 free-text labels
  artistName?: string;
  creatorName?: string;
  year?: number;
  createdAt: number;
  updatedAt: number;
}

export interface Collection {
  id: string;
  name: string;
  description?: string;
  logoAssetId?: string;
  backAssetId?: string;     // default back design for the collection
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