import { forwardRef } from "react";
import type { Card, Collection } from "../../types/card";
import { useAssetUrl } from "../../hooks/useAssetUrl";
import "../../styles/card.css";

interface Props {
  card: Card;
  collection?: Collection;
  scale?: number; // 1 = 750x1050px
}

const CardPreview = forwardRef<HTMLDivElement, Props>(
  ({ card, collection, scale = 1 }, ref) => {
    const artUrl = useAssetUrl(card.artAssetId);
    const logoUrl = useAssetUrl(collection?.logoAssetId);

    return (
      <div style={{ width: 750 * scale, height: 1050 * scale }}>
        <div
          ref={ref}
          className={`card card--r${card.rarity}`}
          style={{ transform: `scale(${scale})`, transformOrigin: "top left" }}
        >
          <div className="card__top">
            <div className="card__collection">
              {logoUrl ? <img src={logoUrl} alt="" /> : collection?.name}
            </div>
            {card.number != null && (
              <div className="card__number">
                No. {String(card.number).padStart(3, "0")}
              </div>
            )}
          </div>

          <div className="card__art">
            {artUrl ? <img src={artUrl} alt={card.name} /> : <span>No image</span>}
          </div>

          <div className="card__body">
            <div className="card__title">
              <h2>{card.name}</h2>
              <span className="card__stars">{"★".repeat(card.rarity)}</span>
            </div>

            {(card.labels?.left || card.labels?.right) && (
              <div className="card__labels">
                <span>{card.labels?.left}</span>
                <span>{card.labels?.right}</span>
              </div>
            )}

            {card.description && <p className="card__desc">{card.description}</p>}
            {card.flavourText && <p className="card__flavour">{card.flavourText}</p>}
          </div>

          <div className="card__bottom">
            <div className="card__creator">
              {card.creatorName}
              {card.year ? ` @${card.year}` : ""}
            </div>
            <div className="card__artist">
              {card.artistName && `Art: ${card.artistName}`}
            </div>
          </div>
        </div>
      </div>
    );
  }
);

export default CardPreview;