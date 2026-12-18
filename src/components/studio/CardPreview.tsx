import type { Card, Collection, Side } from "../../types/card";
import { useAssetUrl } from "../../hooks/useAssetUrl";
import { CardFace, CardBackFace } from "./CardFaces";

interface Props {
  card: Card;
  collection?: Collection;
  scale?: number;
  side?: Side;
}

export default function CardPreview({ card, collection, scale = 1, side = "front" }: Props) {
  const artUrl = useAssetUrl(card.artAssetId);
  const logoUrl = useAssetUrl(collection?.logoAssetId);
  const backUrl = useAssetUrl(card.backAssetId ?? collection?.backAssetId);

  return (
    <div style={{ width: 750 * scale, height: 1050 * scale }}>
      <div style={{ transform: `scale(${scale})`, transformOrigin: "top left", width: 750, height: 1050 }}>
        {side === "front" ? (
          <CardFace card={card} collection={collection} artUrl={artUrl} logoUrl={logoUrl} />
        ) : (
          <CardBackFace backUrl={backUrl} />
        )}
      </div>
    </div>
  );
}