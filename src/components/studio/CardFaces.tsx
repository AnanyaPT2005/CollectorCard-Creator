import type { Card, Collection } from "../../types/card";
import { artLayout } from "../../utils/artLayout";
import { DEFAULT_ACCENT, DEFAULT_SHADE, normalizeLabels, shadeGradient } from "../../utils/cardStyle";
import FitText from "./FitText";
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/400-italic.css";
import "@fontsource/inter/500-italic.css";
import "../../styles/card.css";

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

// 4-point sparkle shape
function sparkle(cx: number, cy: number, w: number, h: number, k = 0.16) {
  const t = [cx, cy - h / 2], r = [cx + w / 2, cy], b = [cx, cy + h / 2], l = [cx - w / 2, cy];
  const dx = w * k, dy = h * k;
  return (
    `M${t} Q${cx + dx},${cy - dy} ${r} Q${cx + dx},${cy + dy} ${b} ` +
    `Q${cx - dx},${cy + dy} ${l} Q${cx - dx},${cy - dy} ${t} Z`
  );
}

function Frame({ uid, accent, hasLogo }: { uid: string; accent: string; hasLogo: boolean }) {
  return (
    <svg className="card__svg" width="750" height="1050" viewBox="0 0 750 1050">
      <defs>
        <mask id={`${uid}-frame`} maskUnits="userSpaceOnUse" x="0" y="0" width="750" height="1050">
          <rect width="750" height="1050" fill="white" />
          <rect x="16" y="21" width="130" height="130" fill="black" />
          {hasLogo && <rect x="600" y="21" width="130" height="130" fill="black" />}
          <rect x="347" y="968" width="56" height="24" fill="black" />
        </mask>
      </defs>
      <rect
        x="31.5" y="35.5" width="687" height="944" rx="23.5"
        fill="none" stroke={accent} strokeWidth="3" mask={`url(#${uid}-frame)`}
      />
      <circle cx="81" cy="86" r="63.5" fill="none" stroke={accent} strokeWidth="3" />
      <path d={sparkle(375, 979.5, 36, 40)} fill={accent} />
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

function Tabs({ uid, colors }: { uid: string; colors: string[] }) {
  const idx = colors.map((_, i) => i);
  return (
    <svg className="card__svg" width="750" height="1050" viewBox="0 0 750 1050">
      <defs>
        {idx.slice(1).map(k => (
          <mask key={k} id={`${uid}-tab-${k}`} maskUnits="userSpaceOnUse" x="0" y="0" width="750" height="1050">
            <rect width="750" height="1050" fill="white" />
            <path d={tabPath(k - 1)} fill="black" stroke="black" strokeWidth="6" strokeLinejoin="round" />
          </mask>
        ))}
      </defs>
      {[...idx].reverse().map(k => (
        <path
          key={k} d={tabPath(k)} fill={colors[k]}
          mask={k > 0 ? `url(#${uid}-tab-${k})` : undefined}
        />
      ))}
    </svg>
  );
}

// Stars are anchored to the right: more stars grow toward the left
function Stars({ count, accent }: { count: number; accent: string }) {
  return (
    <svg className="card__svg" width="750" height="1050" viewBox="0 0 750 1050">
      {Array.from({ length: count }, (_, i) => (
        <path key={i} d={sparkle(674 - 48 * (count - 1 - i), 627, 36, 54, 0.14)} fill={accent} />
      ))}
    </svg>
  );
}

export function CardFace({ card, artUrl, logoUrl }: FaceProps) {
  const accent = card.accent ?? DEFAULT_ACCENT;
  const shade = card.shade ?? DEFAULT_SHADE;
  const uid = "c" + card.id.replace(/[^a-zA-Z0-9]/g, "");
  const hasLogo = !!logoUrl;

  const labels = normalizeLabels(card.labels).filter(l => l.text.trim());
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

      <div className="card__shade" style={{ background: shadeGradient(shade) }} />
      <Frame uid={uid} accent={accent} hasLogo={hasLogo} />
      <div className="card__nameholder" />

      {labels.length > 0 && <Tabs uid={uid} colors={labels.map(l => l.bg)} />}
      <Stars count={card.rarity} accent={accent} />

      {hasLogo && (
        <div className="card__logo">
          <img src={logoUrl} alt="" />
        </div>
      )}

      {card.number != null && (
        <FitText
          deps={String(card.number)} left={33} top={36} width={96} height={100}
          max={80} min={24} style={{ color: accent, textAlign: "center", fontWeight: 400 }}
        >
          {card.number}
        </FitText>
      )}

      {labels.map((l, i) => {
        const start = i === 0 ? TAB_X[0] + 8 : TAB_X[i - 1] + TAB_W[i - 1] + 4;
        const end = TAB_X[i] + TAB_W[i] - 14;
        return (
          <FitText
            key={`t${i}`} deps={l.text} left={start} top={TAB_Y} width={end - start} height={TAB_H}
            max={24} min={10} style={{ color: l.color, textAlign: "center", fontWeight: 400 }}
          >
            {l.text}
          </FitText>
        );
      })}

      <FitText
        deps={card.name} left={44} top={580} width={410} height={68}
        max={36} min={14} style={{ color: accent, fontWeight: 500, textAlign: "left" }}
      >
        {card.name}
      </FitText>
      {card.subtitle && (
        <FitText
          deps={card.subtitle} left={44} top={642} width={410} height={30}
          max={24} min={12}
          style={{ color: accent, fontWeight: 500, fontStyle: "italic", textAlign: "left" }}
        >
          {card.subtitle}
        </FitText>
      )}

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