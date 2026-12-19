import { createElement, type ReactElement } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { toPng } from "html-to-image";
import JSZip from "jszip";
import { jsPDF } from "jspdf";
import { db } from "../db/db";
import { CardFace, CardBackFace } from "../components/studio/CardFaces";
import type { Card, Collection, Side } from "../types/card";

type Progress = (done: number, total: number) => void;
export type PdfMode = "pairs" | "max";

const resolveBackId = (card: Card, col?: Collection) => card.backAssetId ?? col?.backAssetId;

const safeName = (card: Card) =>
  `${String(card.number ?? 0).padStart(3, "0")}-${card.name.replace(/[^\w-]+/g, "_")}`;

const SHADOW_PAD = 60;
const SHADOW_CSS = "drop-shadow(0px 10px 14px rgba(0, 0, 0, 0.5))";

async function waitForRender(host: HTMLElement) {
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  const imgs = Array.from(host.querySelectorAll("img"));
  await Promise.all(
    imgs.map(img =>
      img.complete
        ? Promise.resolve()
        : new Promise<void>(res => {
            img.addEventListener("load", () => res(), { once: true });
            img.addEventListener("error", () => res(), { once: true });
          })
    )
  );
  await document.fonts.ready;
}

// Draws one side of a card off-screen and returns a PNG data URL
export async function renderSidePng(
  card: Card, collection: Collection | undefined, side: Side,
  pixelRatio = 2, shadow = false
): Promise<string> {
  const urls: string[] = [];
  const urlFor = async (id?: string) => {
    if (!id) return undefined;
    const asset = await db.assets.get(id);
    if (!asset) return undefined;
    const u = URL.createObjectURL(asset.blob);
    urls.push(u);
    return u;
  };

  const w = shadow ? 750 + SHADOW_PAD * 2 : 750;
  const h = shadow ? 1050 + SHADOW_PAD * 2 : 1050;
  const host = document.createElement("div");
  host.style.cssText = `position:fixed;left:-10000px;top:0;width:${w}px;height:${h}px;`;
  document.body.appendChild(host);
  const root = createRoot(host);

  try {
    let face: ReactElement;
    if (side === "front") {
      const artUrl = await urlFor(card.artAssetId);
      const logoUrl = await urlFor(card.logoAssetId ?? collection?.logoAssetId);
      face = createElement(CardFace, { card, collection, artUrl, logoUrl });
    } else {
      const backUrl = await urlFor(resolveBackId(card, collection));
      face = createElement(CardBackFace, { backUrl });
    }

    const content = shadow
      ? createElement(
          "div",
          { style: { width: w, height: h, padding: SHADOW_PAD, boxSizing: "border-box" } },
          createElement("div", { style: { width: 750, height: 1050, filter: SHADOW_CSS } }, face)
        )
      : face;

    flushSync(() => root.render(content));
    await waitForRender(host);
    return await toPng(host.firstElementChild as HTMLElement, { pixelRatio });
  } finally {
    root.unmount();
    host.remove();
    urls.forEach(u => URL.revokeObjectURL(u));
  }
}

function downloadUrl(url: string, filename: string) {
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  downloadUrl(url, filename);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Single card, one side (with drop shadow)
export async function downloadPng(card: Card, collection: Collection | undefined, side: Side) {
  if (side === "back" && !resolveBackId(card, collection)) {
    alert("This card has no back design.");
    return;
  }
  const png = await renderSidePng(card, collection, side, 2, true);
  downloadUrl(png, `${safeName(card)}-${side}.png`);
}

// Many cards -> ZIP of PNGs (with drop shadow)
export async function exportZip(cards: Card[], collections: Collection[], onProgress?: Progress) {
  const zip = new JSZip();
  const backCache = new Map<string, string>();

  for (let i = 0; i < cards.length; i++) {
    const card = cards[i];
    const col = collections.find(c => c.id === card.collectionId);
    const base = safeName(card);

    const front = await renderSidePng(card, col, "front", 2, true);
    zip.file(`${base}-front.png`, front.split(",")[1], { base64: true });

    const backId = resolveBackId(card, col);
    if (backId) {
      if (!backCache.has(backId)) backCache.set(backId, await renderSidePng(card, col, "back", 2, true));
      zip.file(`${base}-back.png`, backCache.get(backId)!.split(",")[1], { base64: true });
    }
    onProgress?.(i + 1, cards.length);
  }
  downloadBlob(await zip.generateAsync({ type: "blob" }), "cards.zip");
}

// ---------- A4 PDF ----------
const A4W = 210, A4H = 297;
const CW = 63, CH = 88; // card size in mm
const G = 2;            // gap between cards (cut lines)
const X0 = (A4W - (3 * CW + 2 * G)) / 2; // 8.5
const Y0 = (A4H - (3 * CH + 2 * G)) / 2; // 14.5

// "pairs": 4 front+back pairs per page (3 horizontal pairs + 1 vertical pair)
// "max":   9 faces per page (3 x 3), in the order front, back, front, back...
export async function exportPdf(
  cards: Card[], collections: Collection[], onProgress?: Progress, mode: PdfMode = "pairs"
) {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  doc.setDrawColor(190);
  doc.setLineWidth(0.1);
  const backCache = new Map<string, string>();
  const colOf = (c: Card) => collections.find(x => x.id === c.collectionId);

  async function place(card: Card, side: Side, x: number, y: number) {
    const col = colOf(card);
    let img: string;
    let alias: string | undefined;
    if (side === "front") {
      img = await renderSidePng(card, col, "front", 1);
    } else {
      const id = resolveBackId(card, col)!;
      if (!backCache.has(id)) backCache.set(id, await renderSidePng(card, col, "back", 1));
      img = backCache.get(id)!;
      alias = `back-${id}`;
    }
    doc.addImage(img, "PNG", x, y, CW, CH, alias, "FAST");
    doc.rect(x, y, CW, CH); // cutting guide
  }

  if (mode === "pairs") {
    const xr = X0 + 2 * CW + 2 * G;
    const slots: [number, number][][] = [
      ...[0, 1, 2].map(r => [
        [X0, Y0 + r * (CH + G)],
        [X0 + CW + G, Y0 + r * (CH + G)],
      ] as [number, number][]),
      [[xr, Y0], [xr, Y0 + CH + G]], // vertical pair
    ];

    for (let i = 0; i < cards.length; i++) {
      const card = cards[i];
      const slot = i % slots.length;
      if (i > 0 && slot === 0) doc.addPage();
      await place(card, "front", ...slots[slot][0]);
      if (resolveBackId(card, colOf(card))) await place(card, "back", ...slots[slot][1]);
      onProgress?.(i + 1, cards.length);
    }
  } else {
    const faces: { card: Card; side: Side }[] = [];
    for (const card of cards) {
      faces.push({ card, side: "front" });
      if (resolveBackId(card, colOf(card))) faces.push({ card, side: "back" });
    }
    for (let j = 0; j < faces.length; j++) {
      const slot = j % 9;
      if (j > 0 && slot === 0) doc.addPage();
      const x = X0 + (slot % 3) * (CW + G);
      const y = Y0 + Math.floor(slot / 3) * (CH + G);
      await place(faces[j].card, faces[j].side, x, y);
      onProgress?.(j + 1, faces.length);
    }
  }

  doc.save(mode === "pairs" ? "cards-pairs.pdf" : "cards-max.pdf");
}