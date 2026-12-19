import type { CardLabel } from "../types/card";

export const DEFAULT_ACCENT = "#DADADA";
export const DEFAULT_SHADE = "#000000";
export const DEFAULT_LABEL: CardLabel = { text: "", bg: "#D9D9D9", color: "#000000" };

// Always returns 4 label slots. Also converts old string-only labels.
export function normalizeLabels(raw: unknown): CardLabel[] {
  const arr = Array.isArray(raw) ? raw : [];
  return [0, 1, 2, 3].map(i => {
    const l = arr[i];
    if (typeof l === "string") return { ...DEFAULT_LABEL, text: l };
    if (l && typeof l === "object") return { ...DEFAULT_LABEL, ...(l as Partial<CardLabel>) };
    return { ...DEFAULT_LABEL };
  });
}

// Same gradient stops as the Figma design, in one color
export function shadeGradient(hex: string) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  const n = m ? parseInt(m[1], 16) : 0;
  const rgb = `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
  return (
    `linear-gradient(180deg, rgba(${rgb}, 0) 0%, rgba(${rgb}, 0.4) 15.87%, ` +
    `rgba(${rgb}, 0.6) 26.92%, rgba(${rgb}, 0.8) 38.94%, rgb(${rgb}) 93.27%)`
  );
}