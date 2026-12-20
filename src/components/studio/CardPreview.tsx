
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
} from "react";

import type { Card, Collection, Side } from "../../types/card";
import { useAssetUrl } from "../../hooks/useAssetUrl";
import { artLayout } from "../../utils/artLayout";
import { CardFace, CardBackFace } from "./CardFaces";
interface Props {
  card: Card;
  collection?: Collection;
  scale?: number;
  side?: Side;
  flippable?: boolean;
  pan?: boolean;
  onArtChange?: (patch: {
    artX?: number;
    artY?: number;
    artZoom?: number;
  }) => void;
}

type Gesture =
  | { kind: "pan"; x: number; y: number; ax: number; ay: number }
  | { kind: "pinch"; dist: number; zoom: number }
  | null;

const clamp = (v: number, lo = 0, hi = 100) =>
  Math.min(hi, Math.max(lo, v));

const face: CSSProperties = {
  position: "absolute",
  top: 0,
  left: 0,
  width: 750,
  height: 1050,
  backfaceVisibility: "hidden",
  WebkitBackfaceVisibility: "hidden",
};

export default function CardPreview({
  card,
  collection,
  scale = 1,
  side = "front",
  flippable = false,
  pan = true,
  onArtChange,
}: Props) {
  const artUrl = useAssetUrl(card.artAssetId);
  const logoUrl = useAssetUrl(card.logoAssetId ?? collection?.logoAssetId);
  const backUrl = useAssetUrl(card.backAssetId ?? collection?.backAssetId);

  const [tilt, setTilt] = useState({ x: 0, y: 0 });
const [metallicAngle, setMetallicAngle] = useState(110);
  const stageRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);

  const target = useRef({
    x: 0,
    y: 0,
    mx: 70,
    my: 25,
  });

  const current = useRef({
    x: 0,
    y: 0,
    mx: 70,
    my: 25,
  });

  const pts = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<Gesture>(null);

  // Finish configuration: supports both effects simultaneously.
const finish = card.finish;

const selectedStyles =
  finish?.styles ??
  (finish?.style ? [finish.style] : []);

const holographic = selectedStyles.includes("holographic");
const metallic = selectedStyles.includes("metallic");
const hasFinish = holographic || metallic;

const holoColorMode =
  finish?.holoColorMode ?? finish?.colorMode ?? "rainbow";

const metallicColorMode =
  finish?.metallicColorMode ?? "accent";

const holoColor =
  holoColorMode === "manual"
    ? finish?.holoColor ?? "#a9dfff"
    : card.accent ?? "#a9dfff";

const metallicColor =
  metallicColorMode === "manual"
    ? finish?.metallicColor ?? "#c6d1df"
    : card.accent ?? "#c6d1df";

const metallicRainbow = metallicColorMode === "rainbow";

const metallicTargets =
  finish?.metallicTargets ?? ["border", "text"];

const holoIntensity =
  finish?.holoIntensity ?? finish?.intensity ?? 75;

// const finishVars = {
//   "--finish-intensity": holoIntensity,
//   "--holo-color": holoColor,
//   "--metallic-color": metallicColor,
// } as CSSProperties;

  const canPan =
    pan && !!onArtChange && side === "front" && !!card.artAssetId;

  // Smoothly animate tilt, glare position and metallic shine angle.
  function animateFinish() {
    if (rafRef.current !== null) return;

    const loop = () => {
      const t = target.current;
      const c = current.current;

      c.x += (t.x - c.x) * 0.12;
      c.y += (t.y - c.y) * 0.12;
      c.mx += (t.mx - c.mx) * 0.12;
      c.my += (t.my - c.my) * 0.12;

      const stage = stageRef.current;

      if (stage) {
        stage.style.setProperty("--htg-rx", `${c.x.toFixed(2)}deg`);
        stage.style.setProperty("--htg-ry", `${c.y.toFixed(2)}deg`);

        stage.style.setProperty("--htg-mx", `${c.mx.toFixed(1)}%`);
        stage.style.setProperty("--htg-my", `${c.my.toFixed(1)}%`);

        stage.style.setProperty(
          "--htg-fx",
          `${(-(c.mx - 50) * 0.5).toFixed(1)}px`
        );

        stage.style.setProperty(
          "--htg-fy",
          `${(-(c.my - 50) * 0.4).toFixed(1)}px`
        );

        // Metallic shine angle follows pointer movement.
        const angle = 110 + (c.mx - 50) * 0.7 + (c.my - 50) * 0.3;

stage.style.setProperty(
  "--metal-angle",
  `${angle.toFixed(1)}deg`
);
      }

      const moving =
        Math.abs(t.x - c.x) > 0.05 ||
        Math.abs(t.y - c.y) > 0.05 ||
        Math.abs(t.mx - c.mx) > 0.2 ||
        Math.abs(t.my - c.my) > 0.2;

      if (moving) {
        rafRef.current = requestAnimationFrame(loop);
      } else {
        rafRef.current = null;
      }
    };

    rafRef.current = requestAnimationFrame(loop);
  }

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  function updateFinish(e: PointerEvent<HTMLDivElement>) {
    if (!hasFinish || e.pointerType === "touch") return;

    const rect = e.currentTarget.getBoundingClientRect();

    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;

    target.current = {
      x: (px - 0.5) * 22,
      y: -(py - 0.5) * 18,
      mx: px * 100,
      my: py * 100,
    };
    const angle = 110 + (px * 100 - 50) * 0.7 +
  (py * 100 - 50) * 0.3;

setMetallicAngle(angle);

    animateFinish();
  }

  function begin() {
    const p = [...pts.current.values()];

    if (p.length === 1) {
      gesture.current = {
        kind: "pan",
        x: p[0].x,
        y: p[0].y,
        ax: card.artX ?? 50,
        ay: card.artY ?? 50,
      };
    } else if (p.length >= 2) {
      gesture.current = {
        kind: "pinch",
        dist:
          Math.hypot(
            p[0].x - p[1].x,
            p[0].y - p[1].y
          ) || 1,
        zoom: card.artZoom ?? 1,
      };
    } else {
      gesture.current = null;
    }
  }

  function down(e: PointerEvent<HTMLDivElement>) {
    updateFinish(e);

    if (!hasFinish) {
      const rect = e.currentTarget.getBoundingClientRect();

      const x = (e.clientX - rect.left) / rect.width;
      const y = (e.clientY - rect.top) / rect.height;

      setTilt({
        x: (0.5 - y) * 10,
        y: (x - 0.5) * 10,
      });
    }

    if (!canPan) return;

    e.currentTarget.setPointerCapture(e.pointerId);

    pts.current.set(e.pointerId, {
      x: e.clientX,
      y: e.clientY,
    });

    begin();
  }

  function move(e: PointerEvent<HTMLDivElement>) {
    updateFinish(e);

    if (!hasFinish) {
      const rect = e.currentTarget.getBoundingClientRect();

      const x = (e.clientX - rect.left) / rect.width;
      const y = (e.clientY - rect.top) / rect.height;

      setTilt({
        x: (0.5 - y) * 10,
        y: (x - 0.5) * 10,
      });
    }

    const g = gesture.current;

    if (!g || !onArtChange || !pts.current.has(e.pointerId)) {
      return;
    }

    pts.current.set(e.pointerId, {
      x: e.clientX,
      y: e.clientY,
    });

    if (g.kind === "pan") {
      const { ox, oy } = artLayout(card);

      const dx = (e.clientX - g.x) / scale;
      const dy = (e.clientY - g.y) / scale;

      onArtChange({
        artX: ox > 0 ? clamp(g.ax - (dx / ox) * 100) : g.ax,
        artY: oy > 0 ? clamp(g.ay - (dy / oy) * 100) : g.ay,
      });
    } else {
      const p = [...pts.current.values()];

      const d = Math.hypot(
        p[0].x - p[1].x,
        p[0].y - p[1].y
      );

      onArtChange({
        artZoom: clamp(g.zoom * (d / g.dist), 1, 3),
      });
    }
  }

  function up(e: PointerEvent<HTMLDivElement>) {
    pts.current.delete(e.pointerId);
    begin();
  }

  function resetTilt() {
    setTilt({ x: 0, y: 0 });
    setMetallicAngle(110);

    target.current = {
      x: 0,
      y: 0,
      mx: 70,
      my: 25,
    };

    animateFinish();
  }

  const frontEl = (
    <div
      style={{
        position: "relative",
        width: 750,
        height: 1050,
        overflow: "hidden",
        borderRadius: 37.5,
      }}
    >
      <CardFace
  card={card}
  collection={collection}
  artUrl={artUrl}
  logoUrl={logoUrl}
  metallic={metallic}
  metallicColor={metallicColor}
  metallicAngle={metallicAngle}
  metallicRainbow={metallicRainbow}
  metallicTargets={metallicTargets}
/>

      {holographic && (
  <div
    className="card-holo-overlay"
    aria-hidden="true"
    style={{
      "--finish-intensity": holoIntensity,
      "--holo-color": holoColor,
    } as CSSProperties}
  >
    <span
      className={`card-holo-glare ${
        holoColorMode === "rainbow" ? "rainbow" : ""
      }`}
    />
    <span className="card-holo-foil" />
  </div>
)}
    </div>
  );

  return (
    <div
      style={{
        width: 750 * scale,
        height: 1050 * scale,
        cursor: canPan ? "grab" : "default",
        touchAction: canPan ? "none" : undefined,
      }}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onPointerLeave={resetTilt}
    >
      <div
        style={{
          transform: `scale(${scale})`,
          transformOrigin: "top left",
          width: 750,
          height: 1050,
          perspective: 2500,
        }}
      >
        <div
          ref={stageRef}
          className={hasFinish ? "card-holo-stage" : undefined}
          style={{
            position: "relative",
            width: 750,
            height: 1050,
            transformStyle: "preserve-3d",
            transform: hasFinish
  ? undefined
  : `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
transition: hasFinish
  ? undefined
  : "transform 0.25s ease-out",
          }}
        >
          {flippable ? (
            <div
              style={{
                position: "relative",
                width: 750,
                height: 1050,
                transformStyle: "preserve-3d",
                transition: "transform 0.7s ease",
                transform:
                  side === "back"
                    ? "rotateY(180deg)"
                    : "rotateY(0deg)",
              }}
            >
              <div style={face}>{frontEl}</div>

              <div
                style={{
                  ...face,
                  transform: "rotateY(180deg)",
                }}
              >
                <CardBackFace backUrl={backUrl} />
              </div>
            </div>
          ) : side === "front" ? (
            frontEl
          ) : (
            <CardBackFace backUrl={backUrl} />
          )}
        </div>
      </div>
    </div>
  );
}
