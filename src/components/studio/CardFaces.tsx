import type { Card, Collection } from "../../types/card";
import "../../styles/card.css";

interface FaceProps {
  card: Card;
  collection?: Collection;
  artUrl?: string;
  logoUrl?: string;
}

export function CardFace({ card, collection, artUrl, logoUrl }: FaceProps) {
  return (
    <div className={`card card--r${card.rarity}`}>
      <div className="card__top">
        <div className="card__collection">
          {logoUrl ? <img src={logoUrl} alt="" /> : collection?.name}
        </div>
        {card.number != null && (
          <div className="card__number">No. {String(card.number).padStart(3, "0")}</div>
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
        <div className="card__artist">{card.artistName && `Art: ${card.artistName}`}</div>
      </div>
    </div>
  );
}

export function CardBackFace({ backUrl }: { backUrl?: string }) {
  return (
    <div className="cardback">
      {backUrl ? <img src={backUrl} alt="" /> : <span>No back design</span>}
    </div>
  );
}