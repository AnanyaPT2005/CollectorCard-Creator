import { createElement } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { toPng } from "html-to-image";
import JSZip from "jszip";
import { jsPDF } from "jspdf";
import { db } from "../db/db";
import { CardFace, CardBackFace } from "../components/studio/CardFaces";
import type { Card, Collection, Side } from "../types/card";

type Progress = (done: number, total: number) => void;

const resolveBackId = (card: Card, col?: Collection) => card.backAssetId ?? col?.backAssetId;

const safeName = (card: Card) =>
  `${String(card.number ?? 0).padStart(3, "0")}-${card.name.replace(/[^\w-]+/g, "_")}`;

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
  card: Card, collection: Collection | undefined, side: Side, pixelRatio = 2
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

  const host = document.createElement("div");
  host.style.cssText = "position:fixed;left:-10000px;top:0;width:750px;height:1050px;";
  document.body.appendChild(host);
  const root = createRoot(host);

  try {
    if (side === "front") {
      const artUrl = await urlFor(card.artAssetId);
      const logoUrl = await urlFor(card.logoAssetId ?? collection?.logoAssetId);
      flushSync(() => root.render(createElement(CardFace, { card, collection, artUrl, logoUrl })));
    } else {
      const backUrl = await urlFor(resolveBackId(card, collection));
      flushSync(() => root.render(createElement(CardBackFace, { backUrl })));
    }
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

// Single card, one side
export async function downloadPng(card: Card, collection: Collection | undefined, side: Side) {
  if (side === "back" && !resolveBackId(card, collection)) {
    alert("This card has no back design.");
    return;
  }
  const png = await renderSidePng(card, collection, side, 2);
  downloadUrl(png, `${safeName(card)}-${side}.png`);
}

// Many cards -> ZIP of PNGs
export async function exportZip(cards: Card[], collections: Collection[], onProgress?: Progress) {
  const zip = new JSZip();
  const backCache = new Map<string, string>();

  for (let i = 0; i < cards.length; i++) {
    const card = cards[i];
    const col = collections.find(c => c.id === card.collectionId);
    const base = safeName(card);

    const front = await renderSidePng(card, col, "front", 2);
    zip.file(`${base}-front.png`, front.split(",")[1], { base64: true });

    const backId = resolveBackId(card, col);
    if (backId) {
      if (!backCache.has(backId)) backCache.set(backId, await renderSidePng(card, col, "back", 2));
      zip.file(`${base}-back.png`, backCache.get(backId)!.split(",")[1], { base64: true });
    }
    onProgress?.(i + 1, cards.length);
  }
  downloadBlob(await zip.generateAsync({ type: "blob" }), "cards.zip");
}

// Many cards -> A4 PDF, front and back side by side, as many per page as fit
export async function exportPdf(cards: Card[], collections: Collection[], onProgress?: Progress) {
  const A4W = 210, A4H = 297;
  const CW = 63, CH = 88;     // card size in mm
  const MARGIN = 8;
  const PAIR_GAP = 2;         // between front and back
  const GAP = 4;              // between pairs

  const pairW = CW * 2 + PAIR_GAP;
  const cols = Math.max(1, Math.floor((A4W - 2 * MARGIN + GAP) / (pairW + GAP)));
  const rows = Math.max(1, Math.floor((A4H - 2 * MARGIN + GAP) / (CH + GAP)));
  const perPage = cols * rows;
  const x0 = (A4W - (cols * pairW + (cols - 1) * GAP)) / 2;
  const y0 = (A4H - (rows * CH + (rows - 1) * GAP)) / 2;

  const doc = new jsPDF({ unit: "mm", format: "a4" });
  doc.setDrawColor(190);
  doc.setLineWidth(0.1);
  const backCache = new Map<string, string>();

  for (let i = 0; i < cards.length; i++) {
    const card = cards[i];
    const col = collections.find(c => c.id === card.collectionId);
    const slot = i % perPage;
    if (i > 0 && slot === 0) doc.addPage();

    const x = x0 + (slot % cols) * (pairW + GAP);
    const y = y0 + Math.floor(slot / cols) * (CH + GAP);

    const front = await renderSidePng(card, col, "front", 1); // ~300 DPI at 63mm
    doc.addImage(front, "PNG", x, y, CW, CH, undefined, "FAST");
    doc.rect(x, y, CW, CH); // cutting guide

    const backId = resolveBackId(card, col);
    if (backId) {
      if (!backCache.has(backId)) backCache.set(backId, await renderSidePng(card, col, "back", 1));
      const bx = x + CW + PAIR_GAP;
      doc.addImage(backCache.get(backId)!, "PNG", bx, y, CW, CH, `back-${backId}`, "FAST");
      doc.rect(bx, y, CW, CH);
    }
    onProgress?.(i + 1, cards.length);
  }
  doc.save("cards.pdf");
}