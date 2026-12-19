import type { CardLabel } from "../types/card";

export const DEFAULT_ACCENT = "#DADADA";
export const DEFAULT_SHADE = "#000000";
export const DEFAULT_LABEL: CardLabel = { text: "", bg: "#D9D9D9", color: "#000000" };

// // Minimum contrast between the name text (accent) and the name holder
// const CONTRAST_DARK_HOLDER = 7;   // light accent -> darker holder
// const CONTRAST_LIGHT_HOLDER = 4.5; // dark accent -> lighter holder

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

// ---------- color helpers ----------
function parseHex(hex: string): [number, number, number] {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  const n = m ? parseInt(m[1], 16) : 0;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const rgbString = (hex: string) => parseHex(hex).join(", ");

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  let h = 0, s = 0;
  if (d) {
    s = d / (1 - Math.abs(2 * l - 1));
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return [h, s, l];
}

function hslToHex(h: number, s: number, l: number) {
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const c = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(255 * c).toString(16).padStart(2, "0");
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

function luminance(hex: string) {
  const [r, g, b] = parseHex(hex).map(v => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string) {
  const la = luminance(a), lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

// Holder keeps the accent's hue, but is shifted until the text is readable on it.
// Falls back to black/white so the contrast is always guaranteed.
export function autoNameBg(accent: string, text: string = accent) {
  const [h, s, l] = rgbToHsl(...parseHex(accent));
  const sat = Math.min(s, 0.85);
  const goDarker = luminance(text) > 0.18; // light text -> dark holder
  const target = goDarker ? 7 : 4.5;

  for (let i = 0; i <= 100; i++) {
    const L = Math.min(1, Math.max(0, goDarker ? l - i * 0.01 : l + i * 0.01));
    const c = hslToHex(h, sat, L);
    if (contrast(c, text) >= target) return c;
  }
  return goDarker ? "#000000" : "#FFFFFF";
}

export const resolveNameBg = (nameBg: string | undefined, accent: string, text: string = accent) =>
  nameBg ?? autoNameBg(accent, text);
// Same layout as the Figma design: solid on the left, fading out to the right
export function holderGradient(hex: string) {
  const rgb = rgbString(hex);
  return `linear-gradient(90deg, rgb(${rgb}) 37.5%, rgba(${rgb}, 0) 100%)`;
}

// ---------- description gradient ----------
export function autoShade(accent: string) {
  const [h, s] = rgbToHsl(...parseHex(accent));
  return hslToHex(h, Math.min(s, 0.6), 0.07);
}

// undefined -> black, "auto" -> dark shade of the accent, otherwise the chosen color
export function resolveShade(shade: string | undefined, accent: string) {
  if (!shade) return DEFAULT_SHADE;
  if (shade === "auto") return autoShade(accent);
  return shade;
}

// Same gradient stops as the Figma design, in one color
export function shadeGradient(hex: string) {
  const rgb = rgbString(hex);
  return (
    `linear-gradient(180deg, rgba(${rgb}, 0) 0%, rgba(${rgb}, 0.4) 15.87%, ` +
    `rgba(${rgb}, 0.6) 26.92%, rgba(${rgb}, 0.8) 38.94%, rgb(${rgb}) 93.27%)`
  );
}