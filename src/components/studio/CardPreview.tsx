import { useRef, type CSSProperties } from "react";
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
  pan?: boolean; // allow drag / pinch on the image (default true when onArtChange is given)
  onArtChange?: (patch: { artX?: number; artY?: number; artZoom?: number }) => void;
}

type Gesture =
  | { kind: "pan"; x: number; y: number; ax: number; ay: number }
  | { kind: "pinch"; dist: number; zoom: number }
  | null;

const clamp = (v: number, lo = 0, hi = 100) => Math.min(hi, Math.max(lo, v));

const face: CSSProperties = {
  position: "absolute", top: 0, left: 0, width: 750, height: 1050,
  backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden",
};

export default function CardPreview({
  card, collection, scale = 1, side = "front", flippable = false, pan = true, onArtChange,
}: Props) {
  const artUrl = useAssetUrl(card.artAssetId);
  const logoUrl = useAssetUrl(card.logoAssetId ?? collection?.logoAssetId);
  const backUrl = useAssetUrl(card.backAssetId ?? collection?.backAssetId);

  const pts = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<Gesture>(null);
  const canPan = pan && !!onArtChange && side === "front" && !!card.artAssetId;

  function begin() {
    const p = [...pts.current.values()];
    if (p.length === 1) {
      gesture.current = { kind: "pan", x: p[0].x, y: p[0].y, ax: card.artX ?? 50, ay: card.artY ?? 50 };
    } else if (p.length >= 2) {
      gesture.current = {
        kind: "pinch",
        dist: Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) || 1,
        zoom: card.artZoom ?? 1,
      };
    } else {
      gesture.current = null;
    }
  }

  function down(e: React.PointerEvent<HTMLDivElement>) {
    if (!canPan) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    begin();
  }

  function move(e: React.PointerEvent<HTMLDivElement>) {
    const g = gesture.current;
    if (!g || !onArtChange || !pts.current.has(e.pointerId)) return;
    pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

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
      const d = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y);
      onArtChange({ artZoom: clamp(g.zoom * (d / g.dist), 1, 3) });
    }
  }

  function up(e: React.PointerEvent<HTMLDivElement>) {
    pts.current.delete(e.pointerId);
    begin();
  }

  const frontEl = <CardFace card={card} collection={collection} artUrl={artUrl} logoUrl={logoUrl} />;

  return (
    <div
      style={{
        width: 750 * scale, height: 1050 * scale,
        cursor: canPan ? "grab" : undefined,
        touchAction: canPan ? "none" : undefined,
      }}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
    >
      <div
        style={{
          transform: `scale(${scale})`, transformOrigin: "top left",
          width: 750, height: 1050, perspective: 2500,
        }}
      >
        {flippable ? (
          <div
            style={{
              position: "relative", width: 750, height: 1050,
              transformStyle: "preserve-3d",
              transition: "transform 0.7s ease",
              transform: side === "back" ? "rotateY(180deg)" : "rotateY(0deg)",
            }}
          >
            <div style={face}>{frontEl}</div>
            <div style={{ ...face, transform: "rotateY(180deg)" }}>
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
  );
}