
import { createElement, type ReactElement } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";

import { db } from "../db/db";
import { CardFace, CardBackFace } from "../components/studio/CardFaces";
import type { Card, Collection } from "../types/card";

const CARD_WIDTH = 750;
const CARD_HEIGHT = 1050;

function safeName(name: string) {
  return name.replace(/[^\w-]+/g, "_");
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, char => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[char];
  });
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

  await new Promise<void>((resolve) => {
  requestAnimationFrame(() => resolve());
});
}

async function getAssetUrl(assetId?: string): Promise<string | undefined> {
  if (!assetId) return undefined;

  const asset = await db.assets.get(assetId);
  if (!asset) return undefined;

  return URL.createObjectURL(asset.blob);
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error("Could not embed card image"));
    reader.readAsDataURL(blob);
  });
}

async function makeImageSourcesStandalone(root: HTMLElement) {
  const images = Array.from(root.querySelectorAll("img"));

  await Promise.all(
    images.map(async img => {
      const src = img.getAttribute("src");

      if (!src || src.startsWith("data:")) return;

      try {
        const response = await fetch(src);
        if (!response.ok) return;

        const blob = await response.blob();
        img.setAttribute("src", await blobToDataUrl(blob));
      } catch (error) {
        console.warn("Could not embed image:", src, error);
      }

      img.removeAttribute("srcset");
    })
  );
}

function copyComputedStyles(source: Element, target: Element) {
  const computed = window.getComputedStyle(source);

  if (target instanceof HTMLElement || target instanceof SVGElement) {
    for (let i = 0; i < computed.length; i++) {
      const property = computed[i];
      const value = computed.getPropertyValue(property);

      if (value) {
        target.style.setProperty(
          property,
          value,
          computed.getPropertyPriority(property)
        );
      }
    }
  }

  Array.from(source.children).forEach((child, index) => {
    const targetChild = target.children[index];
    if (targetChild) copyComputedStyles(child, targetChild);
  });
}

/**
 * Keep text and SVG as live elements.
 * Move metallic styling from FitText's outer box to its inner text span.
 */
function prepareMetallicText(root: HTMLElement) {
  const wrappers = Array.from(
    root.querySelectorAll<HTMLElement>(".card__metallic-text")
  );

  wrappers.forEach(wrapper => {
    wrapper.classList.remove("card__metallic-text");

    wrapper.style.background = "none";
    wrapper.style.backgroundImage = "none";
    wrapper.style.backgroundClip = "border-box";
    wrapper.style.webkitBackgroundClip = "border-box";
    wrapper.style.webkitTextFillColor = "initial";
    wrapper.style.color = "inherit";
    wrapper.style.textShadow = "none";

    function wrapTextNodes(parent: Node) {
      Array.from(parent.childNodes).forEach(node => {
        if (node.nodeType === Node.TEXT_NODE) {
          if (!node.textContent?.trim()) return;

          const span = document.createElement("span");
          span.className = "metallic-text-content";
          span.textContent = node.textContent;

          parent.replaceChild(span, node);
        } else if (node.nodeType === Node.ELEMENT_NODE) {
          wrapTextNodes(node);
        }
      });
    }

    wrapTextNodes(wrapper);
  });
}
async function renderStandaloneElement(
  element: ReactElement
): Promise<string> {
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

    const source = host.firstElementChild;

    if (!source) {
      throw new Error("Card rendering failed.");
    }

    const clone = source.cloneNode(true) as HTMLElement;

    copyComputedStyles(source, clone);
    prepareMetallicText(clone);
    await makeImageSourcesStandalone(clone);

    return clone.outerHTML;
  } finally {
    root.unmount();
    host.remove();
  }
}

function createHtml(
  frontMarkup: string,
  backMarkup: string,
  card: Card
) {
  const finish = card.finish;

  const styles =
    finish?.styles ??
    (finish?.style ? [finish.style] : []);

  const holographic = styles.includes("holographic");
  const metallic = styles.includes("metallic");

  const holoMode =
    finish?.holoColorMode ??
    finish?.colorMode ??
    "rainbow";

  const holoColor =
    holoMode === "manual"
      ? finish?.holoColor ?? "#a9dfff"
      : card.accent ?? "#a9dfff";

  const metallicMode = finish?.metallicColorMode ?? "accent";

  const metallicColor =
    metallicMode === "manual"
      ? finish?.metallicColor ?? "#c6d1df"
      : card.accent ?? "#c6d1df";

  const intensity = Math.max(
    0,
    Math.min(100, finish?.holoIntensity ?? finish?.intensity ?? 75)
  );

  const validColor = (color: string, fallback: string) =>
    /^#[0-9a-f]{3,8}$/i.test(color) ? color : fallback;

  const safeHoloColor = validColor(holoColor, "#a9dfff");
  const safeMetallicColor = validColor(metallicColor, "#c6d1df");

  const metallicRainbow = metallicMode === "rainbow";

  const cardTitle = escapeHtml(safeName(card.name));

  const holoOverlay = holographic
    ? `
      <div class="card-holo-overlay" aria-hidden="true">
        <span class="card-holo-glare ${
          holoMode === "rainbow" ? "rainbow" : ""
        }"></span>
        <span class="card-holo-foil"></span>
      </div>
    `
    : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${cardTitle} - Card</title>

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
  touch-action: pan-y;
  --mx: 70%;
  --my: 25%;
  --metal-x: 50%;
  --fx: 0px;
  --fy: 0px;
  --card-scale: 0.5733;
}

.tilt-shell {
  width: 100%;
  height: 100%;
  transform-style: preserve-3d;
  transition: transform 0.12s ease-out;
  will-change: transform;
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
  overflow: hidden;
  border-radius: 5%;
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
}

.front {
  position: relative;
}

.back {
  transform: rotateY(180deg);
}

/* Scale the original card as one unit. */
.front > .card,
.back > .cardback {
  transform: scale(var(--card-scale));
  transform-origin: top left;
}

/* Holographic finish */
.card-holo-overlay {
  position: absolute;
  inset: 0;
  z-index: 20;
  overflow: hidden;
  border-radius: 37.5px;
  pointer-events: none;
}

.card-holo-glare {
  position: absolute;
  inset: -20%;
  background: radial-gradient(
    ellipse at var(--mx, 70%) var(--my, 25%),
    rgba(255,255,255,.85),
    ${safeHoloColor} 20%,
    transparent 55%
  );
  mix-blend-mode: color-dodge;
  opacity: ${intensity / 100};
}

.card-holo-glare.rainbow {
  background: conic-gradient(
    from 0deg at var(--mx, 70%) var(--my, 25%),
    #ff70c8,
    #72e5ff,
    #ffffff,
    #c18cff,
    #ffdb78,
    #ff70c8
  );
}

.card-holo-foil {
  position: absolute;
  inset: -30%;
  background: repeating-linear-gradient(
    115deg,
    rgba(255,255,255,.24) 0px,
    rgba(255,255,255,.24) 1px,
    transparent 1px,
    transparent 4px,
    rgba(255,255,255,.12) 4px,
    rgba(255,255,255,.12) 5px,
    transparent 5px,
    transparent 8px
  );
  mix-blend-mode: overlay;
  opacity: ${intensity / 150};
  transform: translate(var(--fx), var(--fy));
}

/* Metallic text: gradient belongs to the text span, not its box. */
.metallic-export .metallic-text-content {
  display: inline-block;
  color: transparent !important;
  -webkit-text-fill-color: transparent;
  background-image: ${
    metallicRainbow
      ? "linear-gradient(110deg, #ff70c8, #72e5ff, #fff, #c18cff, #ffdb78, #ff70c8)"
      : `repeating-linear-gradient(115deg, rgba(255,255,255,.12) 0px, rgba(255,255,255,.12) 1px, transparent 1px, transparent 3px), linear-gradient(var(--metal-angle,110deg), ${safeMetallicColor} 0%, #fff 22%, #8794a7 38%, #fff 50%, ${safeMetallicColor} 72%, #fff 88%, ${safeMetallicColor} 100%)`
  };
  background-size: 100% 100%, 250% 100%;
  background-position: center, var(--metal-x, 50%) center;
  background-clip: text;
  -webkit-background-clip: text;
  text-shadow: none !important;
}

/* Metallic SVG frame */
.metallic-export .card__frame {
  z-index: 31;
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
  /* Metallic effect applies only to actual text glyphs. */
.metallic-export .metallic-glyph {
  display: inline;
  color: transparent !important;
  -webkit-text-fill-color: transparent !important;
  background-image: ${metallicRainbow
    ? `linear-gradient(
        110deg,
        #ff70c8,
        #72e5ff,
        #ffffff,
        #c18cff,
        #ffdb78,
        #ff70c8
      )`
    : `linear-gradient(
        110deg,
        ${safeMetallicColor} 0%,
        #ffffff 20%,
        #8290a4 38%,
        #ffffff 50%,
        ${safeMetallicColor} 72%,
        #ffffff 88%,
        ${safeMetallicColor} 100%
      )`};
  background-size: 250% 100%;
  background-position: var(--metal-x, 50%) center;
  background-clip: text;
  -webkit-background-clip: text;
  text-shadow: none !important;
}
</style>
</head>

<body>

<div class="viewer" id="viewer">
  <div class="tilt-shell" id="tiltShell">
    <div class="card-inner" id="cardInner">

      <div class="face front ${metallic ? "metallic-export" : ""}">
        ${frontMarkup}
        ${holoOverlay}
      </div>

      <div class="face back">
        ${backMarkup}
      </div>

    </div>
  </div>
</div>

<div class="controls">
  <button id="flipButton" type="button">Flip card</button>
</div>

<div class="hint">Move or drag over the card to tilt · Flip to view the back</div>

<script>
const viewer = document.getElementById("viewer");
const shell = document.getElementById("tiltShell");
const inner = document.getElementById("cardInner");

let flipped = false;

function updateCardScale() {
  const scale = viewer.clientWidth / 750;
  viewer.style.setProperty("--card-scale", scale);
}

updateCardScale();

if (window.ResizeObserver) {
  new ResizeObserver(updateCardScale).observe(viewer);
} else {
  window.addEventListener("resize", updateCardScale);
}

const metallicElements = viewer.querySelectorAll(
  ".metallic-text-content"
);

const metallicCards = viewer.querySelectorAll(".card");

function updateMetallic(x, y) {
  const angle = 110 + (x - 0.5) * 35 + (y - 0.5) * 15;

  metallicCards.forEach(card => {
    card.style.setProperty("--metal-angle", angle + "deg");
  });

  viewer.style.setProperty("--metal-x", (x * 100) + "%");

  metallicElements.forEach(element => {
    element.style.backgroundPosition =
      "center, " + (x * 100) + "% center";
  });
}

function updateTilt(event) {
  const rect = viewer.getBoundingClientRect();

  const x = Math.max(
    0,
    Math.min(1, (event.clientX - rect.left) / rect.width)
  );

  const y = Math.max(
    0,
    Math.min(1, (event.clientY - rect.top) / rect.height)
  );

  const rx = (0.5 - y) * 18;
  const ry = (x - 0.5) * 18;

  viewer.style.setProperty("--mx", (x * 100) + "%");
  viewer.style.setProperty("--my", (y * 100) + "%");
  viewer.style.setProperty("--fx", ((x - 0.5) * -24) + "px");
  viewer.style.setProperty("--fy", ((y - 0.5) * -24) + "px");

  shell.style.transform =
    "rotateX(" + rx + "deg) rotateY(" + ry + "deg)";

  updateMetallic(x, y);
}

function resetTilt() {
  shell.style.transform = "rotateX(0deg) rotateY(0deg)";

  viewer.style.setProperty("--mx", "70%");
  viewer.style.setProperty("--my", "25%");
  viewer.style.setProperty("--fx", "0px");
  viewer.style.setProperty("--fy", "0px");

  updateMetallic(0.5, 0.5);
}

viewer.addEventListener("pointermove", updateTilt);
viewer.addEventListener("pointerleave", resetTilt);
viewer.addEventListener("pointercancel", resetTilt);

document.getElementById("flipButton").addEventListener("click", () => {
  flipped = !flipped;
  inner.classList.toggle("flipped", flipped);
});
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

    const metallicMode = finish?.metallicColorMode ?? "accent";

    const metallicColor =
      metallicMode === "manual"
        ? finish?.metallicColor ?? "#c6d1df"
        : card.accent ?? "#c6d1df";

    const metallicTargets = finish?.metallicTargets ?? [
      "border",
      "text",
    ];

    const frontMarkup = await renderStandaloneElement(
      createElement(CardFace, {
        card,
        collection,
        artUrl,
        logoUrl,
        metallic,
        metallicColor,
        metallicAngle: 110,
        metallicRainbow: metallicMode === "rainbow",
        metallicTargets,
      })
    );

    const backMarkup = await renderStandaloneElement(
      createElement(CardBackFace, { backUrl })
    );

    const html = createHtml(frontMarkup, backMarkup, card);

    const blob = new Blob([html], {
      type: "text/html;charset=utf-8",
    });

    const downloadUrl = URL.createObjectURL(blob);

    const anchor = document.createElement("a");
    anchor.href = downloadUrl;
    anchor.download = `${safeName(card.name)}-card.html`;

    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();

    setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
  } finally {
    urls.forEach(url => URL.revokeObjectURL(url));
  }
}
