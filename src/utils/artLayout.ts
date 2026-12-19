import type { Card } from "../types/card";

export const CARD_W = 750;
export const CARD_H = 1050;

// Works out exactly where the art image sits inside the card.
// "Cover" size first, then zoom, then X/Y (0-100) slide it across the overflow.
export function artLayout(card: Card) {
  const nw = card.artW || CARD_W;
  const nh = card.artH || CARD_H;
  const zoom = Math.max(1, card.artZoom ?? 1);

  const scale = Math.max(CARD_W / nw, CARD_H / nh) * zoom;
  const w = nw * scale;
  const h = nh * scale;

  const ox = Math.max(0, w - CARD_W); // how much the image overflows sideways
  const oy = Math.max(0, h - CARD_H); // how much it overflows vertically

  const x = card.artX ?? 50;
  const y = card.artY ?? 50;

  return { w, h, ox, oy, left: -ox * (x / 100), top: -oy * (y / 100) };
}