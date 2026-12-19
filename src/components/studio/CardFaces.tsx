import type { Card, Collection } from "../../types/card";
import { artLayout } from "../../utils/artLayout";
import FitText from "./FitText";
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/400-italic.css";
import "@fontsource/inter/500-italic.css";
import "../../styles/card.css";

// Start loading fonts early so export never uses a fallback font
if (typeof document !== "undefined" && document.fonts) {
  ["400 20px Inter", "500 36px Inter", "italic 400 24px Inter", "italic 500 24px Inter"].forEach(f =>
    document.fonts.load(f).catch(() => {})
  );
}

interface FaceProps {
  card: Card;
  collection?: Collection;
  artUrl?: string;
  logoUrl?: string;
}

const LINE = "#DADADA";

// 4-point sparkle shape
function sparkle(cx: number, cy: number, w: number, h: number, k = 0.16) {
  const t = [cx, cy - h / 2], r = [cx + w / 2, cy], b = [cx, cy + h / 2], l = [cx - w / 2, cy];
  const dx = w * k, dy = h * k;
  return (
    `M${t} Q${cx + dx},${cy - dy} ${r} Q${cx + dx},${cy + dy} ${b} ` +
    `Q${cx - dx},${cy + dy} ${l} Q${cx - dx},${cy - dy} ${t} Z`
  );
}

function Frame() {
  return (
    <svg className="card__svg" width="750" height="1050" viewBox="0 0 750 1050">
      <defs>
        <mask id="card-frame-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="750" height="1050">
          <rect width="750" height="1050" fill="white" />
          <rect x="16" y="21" width="130" height="130" fill="black" />   {/* number badge area */}
          <rect x="600" y="21" width="130" height="130" fill="black" />  {/* logo area */}
          <rect x="347" y="968" width="56" height="24" fill="black" />   {/* gap for bottom star */}
        </mask>
      </defs>
      <rect
        x="31.5" y="35.5" width="687" height="944" rx="23.5"
        fill="none" stroke={LINE} strokeWidth="3" mask="url(#card-frame-mask)"
      />
      <circle cx="81" cy="86" r="63.5" fill="none" stroke={LINE} strokeWidth="3" />
      <path d={sparkle(375, 979.5, 36, 40)} fill={LINE} />
    </svg>
  );
}

// ----- label tabs -----
const TAB_X = [34, 153, 296, 439];
const TAB_W = [139, 164, 164, 164];
const TAB_Y = 549;
const TAB_H = 28;

const tabPath = (i: number) => {
  const x = TAB_X[i], w = TAB_W[i];
  return `M${x},${TAB_Y} H${x + w - TAB_H} A${TAB_H},${TAB_H} 0 0 1 ${x + w},${TAB_Y + TAB_H} H${x} Z`;
};

function Tabs({ count }: { count: number }) {
  const idx = Array.from({ length: count }, (_, i) => i);
  return (
    <svg className="card__svg" width="750" height="1050" viewBox="0 0 750 1050">
      <defs>
        {idx.slice(1).map(k => (
          <mask
            key={k} id={`card-tab-mask-${k}`}
            maskUnits="userSpaceOnUse" x="0" y="0" width="750" height="1050"
          >
            <rect width="750" height="1050" fill="white" />
            {/* small gap around the tab on top */}
            <path d={tabPath(k - 1)} fill="black" stroke="black" strokeWidth="6" strokeLinejoin="round" />
          </mask>
        ))}
      </defs>
      {[...idx].reverse().map(k => (
        <path
          key={k} d={tabPath(k)} fill="#D9D9D9"
          mask={k > 0 ? `url(#card-tab-mask-${k})` : undefined}
        />
      ))}
    </svg>
  );
}

function Stars({ count }: { count: number }) {
  return (
    <svg className="card__svg" width="750" height="1050" viewBox="0 0 750 1050">
      {Array.from({ length: count }, (_, i) => (
        <path key={i} d={sparkle(482 + 48 * i, 627, 36, 54, 0.14)} fill={LINE} />
      ))}
    </svg>
  );
}

export function CardFace({ card, artUrl, logoUrl }: FaceProps) {
  const labels = (Array.isArray(card.labels) ? card.labels : [])
    .map(l => l.trim())
    .filter(Boolean)
    .slice(0, 4);

  const art = artLayout(card);
  const creator = [card.creatorName, card.year ? `@${card.year}` : ""].filter(Boolean).join(" ");
  const descKey = `${card.description ?? ""}|${card.flavourText ?? ""}`;

  return (
    <div className="card">
      <div className="card__art">
        {artUrl ? (
          <img
            src={artUrl}
            alt=""
            draggable={false}
            style={{ left: art.left, top: art.top, width: art.w, height: art.h }}
          />
        ) : (
          <span>Insert image</span>
        )}
      </div>

      <div className="card__shade" />
      <Frame />
      <div className="card__nameholder" />

      {labels.length > 0 && <Tabs count={labels.length} />}
      <Stars count={card.rarity} />

      <div className="card__logo">{logoUrl ? <img src={logoUrl} alt="" /> : "Logo"}</div>

      {/* card number (inside the circle) */}
      {card.number != null && (
        <FitText
          deps={String(card.number)} left={33} top={36} width={96} height={100}
          max={80} min={24} style={{ color: LINE, textAlign: "center", fontWeight: 400 }}
        >
          {card.number}
        </FitText>
      )}

      {/* label texts */}
      {labels.map((text, i) => {
        const start = i === 0 ? TAB_X[0] + 8 : TAB_X[i - 1] + TAB_W[i - 1] + 4;
        const end = TAB_X[i] + TAB_W[i] - 14;
        return (
          <FitText
            key={`t${i}`} deps={text} left={start} top={TAB_Y} width={end - start} height={TAB_H}
            max={24} min={10} style={{ color: "#000000", textAlign: "center", fontWeight: 400 }}
          >
            {text}
          </FitText>
        );
      })}

      {/* name + subtitle */}
      <FitText
        deps={card.name} left={44} top={580} width={410} height={68}
        max={36} min={14} style={{ color: "#FFFFFF", fontWeight: 500 }}
      >
        {card.name}
      </FitText>
      {card.subtitle && (
        <FitText
          deps={card.subtitle} left={44} top={642} width={410} height={30}
          max={24} min={12} style={{ color: "#FFFFFF", fontWeight: 500, fontStyle: "italic" }}
        >
          {card.subtitle}
        </FitText>
      )}

      {/* description + flavour text */}
      {(card.description || card.flavourText) && (
        <FitText
          deps={descKey} left={72} top={707} width={605} height={248}
          max={24} min={11} multiline
          style={{ color: "#FFFFFF", textAlign: "center", fontWeight: 400, textShadow: "0px 2px 2px rgba(55, 55, 55, 0.25)" }}
        >
          {card.description && <div>{card.description}</div>}
          {card.flavourText && (
            <div style={{ fontStyle: "italic", marginTop: card.description ? 10 : 0 }}>
              {card.flavourText}
            </div>
          )}
        </FitText>
      )}

      {/* bottom credits */}
      {creator && (
        <FitText
          deps={creator} left={35} top={995} width={300} height={36}
          max={20} min={10} style={{ color: "#FFFFFF", fontWeight: 400, textAlign: "left" }}
        >
          {creator}
        </FitText>
      )}
      {card.artistName && (
        <FitText
          deps={card.artistName} left={420} top={995} width={300} height={36}
          max={20} min={10} style={{ color: "#FFFFFF", fontWeight: 400, textAlign: "right" }}
        >
          {card.artistName}
        </FitText>
      )}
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