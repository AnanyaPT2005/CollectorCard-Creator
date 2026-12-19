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
  flippable?: boolean; // renders both faces with a flip animation
  onArtChange?: (patch: { artX: number; artY: number }) => void;
}

const clamp = (v: number) => Math.min(100, Math.max(0, v));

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
  card, collection, scale = 1, side = "front", flippable = false, onArtChange,
}: Props) {
  const artUrl = useAssetUrl(card.artAssetId);
  const logoUrl = useAssetUrl(card.logoAssetId ?? collection?.logoAssetId);
  const backUrl = useAssetUrl(card.backAssetId ?? collection?.backAssetId);

  const drag = useRef<{ x: number; y: number; ax: number; ay: number } | null>(null);
  const canPan = !!onArtChange && side === "front" && !!card.artAssetId;

  function down(e: React.PointerEvent<HTMLDivElement>) {
    if (!canPan) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, ax: card.artX ?? 50, ay: card.artY ?? 50 };
  }

  function move(e: React.PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d || !onArtChange) return;
    const { ox, oy } = artLayout(card);
    const dx = (e.clientX - d.x) / scale;
    const dy = (e.clientY - d.y) / scale;
    onArtChange({
      artX: ox > 0 ? clamp(d.ax - (dx / ox) * 100) : d.ax,
      artY: oy > 0 ? clamp(d.ay - (dy / oy) * 100) : d.ay,
    });
  }

  const up = () => { drag.current = null; };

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