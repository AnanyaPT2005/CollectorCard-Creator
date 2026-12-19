import type { Card, Collection } from "../../types/card";
import { artLayout } from "../../utils/artLayout";
import {
  DEFAULT_ACCENT, holderGradient, normalizeLabels, resolveNameBg, resolveShade, shadeGradient,
} from "../../utils/cardStyle";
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

// Drop shadow: 2px blur, 4px down (border also 2px right). Change the opacity here.
const SHADOW_OPACITY = 0.4;
const SHADOW_TEXT = `0px 4px 2px rgba(0, 0, 0, ${SHADOW_OPACITY})`;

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
  const shadow = (id: string, dx: number) => (
    <filter id={`${uid}-${id}`} filterUnits="userSpaceOnUse" x="0" y="0" width="750" height="1050">
      <feDropShadow dx={dx} dy={4} stdDeviation={1} floodColor="#000000" floodOpacity={SHADOW_OPACITY} />
    </filter>
  );

  return (
    <svg className="card__svg" width="750" height="1050" viewBox="0 0 750 1050">
      <defs>
        <mask id={`${uid}-frame`} maskUnits="userSpaceOnUse" x="0" y="0" width="750" height="1050">
          <rect width="750" height="1050" fill="white" />
          <rect x="16" y="21" width="130" height="130" fill="black" />
          {hasLogo && <rect x="600" y="21" width="130" height="130" fill="black" />}
          <rect x="347" y="968" width="56" height="24" fill="black" />
        </mask>
        {shadow("sb", 2)}
        {shadow("ss", 0)}
      </defs>
      <rect
        x="31.5" y="35.5" width="687" height="944" rx="23.5"
        fill="none" stroke={accent} strokeWidth="3"
        filter={`url(#${uid}-sb)`} mask={`url(#${uid}-frame)`}
      />
      <circle
        cx="81" cy="86" r="63.5" fill="none" stroke={accent} strokeWidth="3"
        filter={`url(#${uid}-ss)`}
      />
      <path d={sparkle(375, 979.5, 36, 40)} fill={accent} filter={`url(#${uid}-ss)`} />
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
  const shade = resolveShade(card.shade, accent);
    const textColor = card.textColor ?? accent;
      const descColor = card.descColor ?? "#FFFFFF";
  const starColor = card.starColor ?? accent;
  const nameBg = resolveNameBg(card.nameBg, accent, textColor);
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
      
      <div className="card__nameholder" style={{ background: holderGradient(nameBg) }} />
      <Frame uid={uid} accent={accent} hasLogo={hasLogo} />

      {labels.length > 0 && <Tabs uid={uid} colors={labels.map(l => l.bg)} />}
            <Stars count={card.rarity} accent={starColor} />

      {hasLogo && (
        <div className="card__logo">
          <img src={logoUrl} alt="" />
        </div>
      )}

      {card.number != null && (
        <FitText
          deps={String(card.number)} left={33} top={36} width={96} height={100}
          max={80} min={24}
          style={{ color: accent, textAlign: "center", fontWeight: 400, textShadow: SHADOW_TEXT }}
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
        max={36} min={14}
        style={{ color: textColor, fontWeight: 500, textAlign: "left", textShadow: SHADOW_TEXT }}
      >
        {card.name}
      </FitText>
      {card.subtitle && (
        <FitText
          deps={card.subtitle} left={44} top={639} width={410} height={28}
          max={24} min={12}
          style={{ color: textColor, fontWeight: 500, fontStyle: "italic", textAlign: "left", textShadow: SHADOW_TEXT }}
        >
          {card.subtitle}
        </FitText>
      )}

            {(card.hp != null || card.attack != null) && (
        <>
          {card.hp != null && (
            <FitText
              deps={String(card.hp)}
              left={72}
              top={678}
              width={260}
              height={38}
              max={26}
              min={13}
              style={{
                color: descColor,
                textAlign: "left",
                fontWeight: 500,
                textShadow: SHADOW_TEXT,
              }}
            >
              HP: {card.hp}
            </FitText>
          )}

          {card.attack != null && (
            <FitText
              deps={String(card.attack)}
              left={418}
              top={678}
              width={260}
              height={38}
              max={26}
              min={13}
              style={{
                color: descColor,
                textAlign: "right",
                fontWeight: 500,
                textShadow: SHADOW_TEXT,
              }}
            >
              ATK: {card.attack}
            </FitText>
          )}
        </>
      )}

            {(card.description || card.flavourText) && (
        <FitText
          deps={descKey}
          left={72}
          top={card.hp != null || card.attack != null ? 730 : 707}
          width={605}
          height={card.hp != null || card.attack != null ? 225 : 248}
          max={24}
          min={11}
          multiline
          style={{ color: descColor, textAlign: "center", fontWeight: 400, textShadow: SHADOW_TEXT }}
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