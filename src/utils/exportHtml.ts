
import { createElement, type ReactElement } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { toCanvas } from "html-to-image";

import { db } from "../db/db";
import { CardFace, CardBackFace } from "../components/studio/CardFaces";
import type { Card, Collection } from "../types/card";

const CARD_WIDTH = 750;
const CARD_HEIGHT = 1050;

function safeName(name: string) {
  return name.replace(/[^\w-]+/g, "_");
}

async function waitForImages(host: HTMLElement) {
  await document.fonts.ready;

  const images = Array.from(host.querySelectorAll("img"));

  await Promise.all(
    images.map(img => {
      if (img.complete) return Promise.resolve();

      return new Promise<void>(resolve => {
        img.addEventListener("load", () => resolve(), { once: true });
        img.addEventListener("error", () => resolve(), { once: true });
      });
    })
  );

  await new Promise<void>(resolve =>
    requestAnimationFrame(() => resolve())
  );
}

async function renderWebP(element: ReactElement): Promise<string> {
  const host = document.createElement("div");

  host.style.cssText = `
    position: fixed;
    left: -10000px;
    top: 0;
    width: ${CARD_WIDTH}px;
    height: ${CARD_HEIGHT}px;
    overflow: hidden;
  `;

  document.body.appendChild(host);

  const root = createRoot(host);

  try {
    flushSync(() => root.render(element));

    await waitForImages(host);

    const canvas = await toCanvas(
      host.firstElementChild as HTMLElement,
      {
        pixelRatio: 2,
        cacheBust: true,
        width: CARD_WIDTH,
        height: CARD_HEIGHT,
      }
    );

    return canvas.toDataURL("image/webp", 0.92);
  } finally {
    root.unmount();
    host.remove();
  }
}

async function getAssetUrl(assetId?: string): Promise<string | undefined> {
  if (!assetId) return undefined;

  const asset = await db.assets.get(assetId);

  if (!asset) return undefined;

  return URL.createObjectURL(asset.blob);
}

function createHtml(
  frontImage: string,
  backImage: string,
  card: Card
) {
  const finish = card.finish;

  const styles =
    finish?.styles ??
    (finish?.style ? [finish.style] : []);

  const holographic = styles.includes("holographic");

  const holoMode =
    finish?.holoColorMode ??
    finish?.colorMode ??
    "rainbow";

  const holoColor =
    holoMode === "manual"
      ? finish?.holoColor ?? "#a9dfff"
      : card.accent ?? "#a9dfff";

  const intensity = Math.max(
    0,
    Math.min(100, finish?.holoIntensity ?? finish?.intensity ?? 75)
  );

  const safeColor = /^#[0-9a-f]{3,8}$/i.test(holoColor)
    ? holoColor
    : "#a9dfff";

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${safeName(card.name)} - Card</title>

<style>
* {
  box-sizing: border-box;
}

body {
  margin: 0;
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 20px;
  padding: 24px;
  background: #15151b;
  color: white;
  font-family: system-ui, sans-serif;
  overflow-x: hidden;
}

.viewer {
  width: min(75vw, 430px);
  aspect-ratio: 750 / 1050;
  perspective: 1400px;
  touch-action: none;
}

.tilt-shell {
  width: 100%;
  height: 100%;
  transform-style: preserve-3d;
  transition: transform 0.12s ease-out;
}

.card-inner {
  position: relative;
  width: 100%;
  height: 100%;
  transform-style: preserve-3d;
  transition: transform 0.7s ease;
}

.card-inner.flipped {
  transform: rotateY(180deg);
}

.face {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  border-radius: 5%;
  overflow: hidden;
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
}

.face img {
  width: 100%;
  height: 100%;
  display: block;
  object-fit: fill;
}

.back {
  transform: rotateY(180deg);
}

.holo {
  position: absolute;
  inset: 0;
  pointer-events: none;
  opacity: ${intensity / 100};
  mix-blend-mode: color-dodge;
  background:
    radial-gradient(
      circle at var(--mx, 70%) var(--my, 25%),
      rgba(255,255,255,.9),
      ${safeColor} 12%,
      transparent 55%
    ),
    ${holoMode === "rainbow"
      ? "conic-gradient(from 0deg at var(--mx, 70%) var(--my, 25%), #ff70c8, #72e5ff, #fff, #c18cff, #ffdb78, #ff70c8)"
      : "linear-gradient(125deg, transparent, rgba(255,255,255,.2), transparent)"};
}

.controls {
  display: flex;
  align-items: center;
  gap: 12px;
}

button {
  padding: 10px 22px;
  border: 1px solid #45475a;
  border-radius: 9px;
  background: #272938;
  color: white;
  font-size: 14px;
  cursor: pointer;
}

button:hover {
  background: #383b50;
}

.hint {
  color: #999;
  font-size: 12px;
  text-align: center;
}

@media (max-width: 600px) {
  body {
    padding: 16px;
  }

  .viewer {
    width: min(88vw, 430px);
  }
}
</style>
</head>

<body>

<div class="viewer" id="viewer">
  <div class="tilt-shell" id="tiltShell">
    <div class="card-inner" id="cardInner">

      <div class="face front">
        <img src="${frontImage}" alt="Card front">
        ${holographic ? '<div class="holo"></div>' : ""}
      </div>

      <div class="face back">
        <img src="${backImage}" alt="Card back">
      </div>

    </div>
  </div>
</div>

<div class="controls">
  <button id="flipButton">Flip card</button>
  <button id="resetButton">Reset tilt</button>
</div>

<div class="hint">Drag to tilt · Flip to view the back</div>

<script>
const viewer = document.getElementById("viewer");
const shell = document.getElementById("tiltShell");
const inner = document.getElementById("cardInner");

let flipped = false;

function updateTilt(e) {
  const rect = viewer.getBoundingClientRect();

  const x = (e.clientX - rect.left) / rect.width;
  const y = (e.clientY - rect.top) / rect.height;

  const rx = (0.5 - y) * 18;
  const ry = (x - 0.5) * 18;

  shell.style.transform =
    "rotateX(" + rx + "deg) rotateY(" + ry + "deg)";

  viewer.style.setProperty("--mx", (x * 100) + "%");
  viewer.style.setProperty("--my", (y * 100) + "%");
}

function resetTilt() {
  shell.style.transform = "rotateX(0deg) rotateY(0deg)";
  viewer.style.setProperty("--mx", "70%");
  viewer.style.setProperty("--my", "25%");
}

viewer.addEventListener("pointermove", updateTilt);
viewer.addEventListener("pointerleave", resetTilt);
viewer.addEventListener("pointercancel", resetTilt);

document.getElementById("flipButton").addEventListener("click", () => {
  flipped = !flipped;
  inner.classList.toggle("flipped", flipped);
});

document.getElementById("resetButton").addEventListener("click", resetTilt);
</script>

</body>
</html>`;
}

export async function exportHtml(
  card: Card,
  collection?: Collection
) {
  const urls: string[] = [];

  try {
    const artUrl = await getAssetUrl(card.artAssetId);
    const logoUrl = await getAssetUrl(
      card.logoAssetId ?? collection?.logoAssetId
    );
    const backUrl = await getAssetUrl(
      card.backAssetId ?? collection?.backAssetId
    );

    [artUrl, logoUrl, backUrl].forEach(url => {
      if (url) urls.push(url);
    });

    const finish = card.finish;

    const styles =
      finish?.styles ??
      (finish?.style ? [finish.style] : []);

    const metallic = styles.includes("metallic");

    const metallicMode =
      finish?.metallicColorMode ?? "accent";

    const metallicColor =
      metallicMode === "manual"
        ? finish?.metallicColor ?? "#c6d1df"
        : card.accent ?? "#c6d1df";

    const front = await renderWebP(
      createElement(CardFace, {
        card,
        collection,
        artUrl,
        logoUrl,
        metallic,
        metallicColor,
        metallicAngle: 110,
        metallicRainbow: metallicMode === "rainbow",
        metallicTargets: finish?.metallicTargets ?? [
          "border",
          "text",
        ],
      })
    );

    const back = await renderWebP(
      createElement(CardBackFace, { backUrl })
    );

    const html = createHtml(front, back, card);

    const blob = new Blob([html], {
      type: "text/html;charset=utf-8",
    });

    const downloadUrl = URL.createObjectURL(blob);

    const anchor = document.createElement("a");
    anchor.href = downloadUrl;
    anchor.download = `${safeName(card.name)}-card.html`;
    anchor.click();

    setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
  } finally {
    urls.forEach(url => URL.revokeObjectURL(url));
  }
}
