export type Rarity = 1 | 2 | 3 | 4 | 5; // number of stars
export type Side = "front" | "back";

export interface CardLabel {
  text: string;
  bg: string;     // label holder color
  color: string;  // label font color
}

export interface LabelPreset extends CardLabel {
  id: string;
}


export type FinishStyle = "holographic" | "metallic";

export type FinishTarget =
  | "border"
  | "logo"
  | "text"
  | "surface";

export type MetallicTarget =
  | "border"
  | "text"
  | "stars"
  | "description"
  | "stats";

export type FinishColorMode =
  | "rainbow"
  | "accent"
  | "manual"
  | "dominant"; // Legacy compatibility

export interface CardFinish {
  enabled?: boolean;
  styles?: FinishStyle[];
  style?: FinishStyle; // Legacy compatibility

  targets: FinishTarget[];

  // Separate color modes
  holoColorMode?: FinishColorMode;
  metallicColorMode?: FinishColorMode;

  // Separate colors
  holoColor?: string;
  metallicColor?: string;

  // Separate intensity
  holoIntensity?: number;

  // Metallic element selection
  metallicTargets?: MetallicTarget[];

  // Legacy properties
  colorMode?: FinishColorMode;
  intensity: number;
  customColor?: string;
}




export interface Card {
  id: string;
  name: string;
  subtitle?: string;
  rarity: Rarity;
    hp?: number;
  attack?: number;
  number?: number;
  collectionId?: string;
  templateId: string;
  accent?: string;          // replaces all #DADADA elements
    textColor?: string;       // name & subtitle text color (defaults to accent)
      descColor?: string;       // description + flavour text color
  starColor?: string;       // rarity star color (defaults to accent)
  nameBg?: string;          // name holder color (auto from accent if empty)
  shade?: string;           // description gradient: hex, "auto", or empty (= black)
  artAssetId?: string;
  artW?: number;
  artH?: number;
  artZoom?: number;
  artX?: number;
  artY?: number;
  logoAssetId?: string;
  backAssetId?: string;
  description?: string;
  flavourText?: string;
  labels?: CardLabel[];     // up to 4
  artistName?: string;
  creatorName?: string;
  year?: number;
  createdAt: number;
  updatedAt: number;
  finish?: CardFinish;
}

export interface Collection {
  id: string;
  name: string;
  description?: string;
  logoAssetId?: string;
  backAssetId?: string;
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