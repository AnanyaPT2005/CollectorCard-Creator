
import type { CSSProperties } from "react";
import type {
  Card,
  Collection,
  MetallicTarget,
} from "../../types/card";

import { artLayout } from "../../utils/artLayout";
import {
  DEFAULT_ACCENT,
  holderGradient,
  normalizeLabels,
  resolveNameBg,
  resolveShade,
  shadeGradient,
} from "../../utils/cardStyle";

import FitText from "./FitText";

import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/400-italic.css";
import "@fontsource/inter/500-italic.css";
import "../../styles/card.css";

if (typeof document !== "undefined" && document.fonts) {
  [
    "400 20px Inter",
    "500 36px Inter",
    "italic 400 24px Inter",
    "italic 500 24px Inter",
  ].forEach(f => document.fonts.load(f).catch(() => {}));
}

const SHADOW_OPACITY = 0.4;
const SHADOW_TEXT = `0px 4px 2px rgba(0, 0, 0, ${SHADOW_OPACITY})`;

interface FaceProps {
  card: Card;
  collection?: Collection;
  artUrl?: string;
  logoUrl?: string;

  metallic?: boolean;
  metallicColor?: string;
  metallicAngle?: number;
  metallicRainbow?: boolean;
  metallicTargets?: MetallicTarget[];
}

function sparkle(
  cx: number,
  cy: number,
  w: number,
  h: number,
  k = 0.16
) {
  const t = [cx, cy - h / 2];
  const r = [cx + w / 2, cy];
  const b = [cx, cy + h / 2];
  const l = [cx - w / 2, cy];

  const dx = w * k;
  const dy = h * k;

  return (
    `M${t} Q${cx + dx},${cy - dy} ${r} Q${cx + dx},${cy + dy} ${b} ` +
    `Q${cx - dx},${cy + dy} ${l} Q${cx - dx},${cy - dy} ${t} Z`
  );
}

// Metallic gradient stops
function MetallicStops({
  color,
  rainbow,
}: {
  color: string;
  rainbow: boolean;
}) {
  if (rainbow) {
    return (
      <>
        <stop offset="0%" stopColor="#ff70c8" />
        <stop offset="20%" stopColor="#72e5ff" />
        <stop offset="40%" stopColor="#ffffff" />
        <stop offset="60%" stopColor="#c18cff" />
        <stop offset="80%" stopColor="#ffdb78" />
        <stop offset="100%" stopColor="#ff70c8" />
      </>
    );
  }

  return (
    <>
      <stop offset="0%" stopColor={color} />
      <stop offset="20%" stopColor="#ffffff" />
      <stop offset="38%" stopColor={color} />
      <stop offset="50%" stopColor="#ffffff" />
      <stop offset="65%" stopColor="#8290a4" />
      <stop offset="82%" stopColor="#ffffff" />
      <stop offset="100%" stopColor={color} />
    </>
  );
}

// Card frame
function Frame({
  uid,
  accent,
  hasLogo,
  metallic = false,
  metallicColor = "#c6d1df",
  metallicAngle = 110,
  metallicRainbow = false,
}: {
  uid: string;
  accent: string;
  hasLogo: boolean;
  metallic?: boolean;
  metallicColor?: string;
  metallicAngle?: number;
  metallicRainbow?: boolean;
}) {
  const frameStroke = metallic
    ? `url(#${uid}-metallic)`
    : accent;

  const shadow = (id: string, dx: number) => (
    <filter
      id={`${uid}-${id}`}
      filterUnits="userSpaceOnUse"
      x="0"
      y="0"
      width="750"
      height="1050"
    >
      <feDropShadow
        dx={dx}
        dy={4}
        stdDeviation={1}
        floodColor="#000000"
        floodOpacity={SHADOW_OPACITY}
      />
    </filter>
  );

  return (
    <svg
      className="card__svg card__frame"
      width="750"
      height="1050"
      viewBox="0 0 750 1050"
      style={{
        position: "absolute",
        inset: 0,
        zIndex: metallic ? 31 : undefined,
        pointerEvents: "none",
      }}
    >
      <defs>
        <linearGradient
          id={`${uid}-metallic`}
          x1="0%"
          y1="0%"
          x2="100%"
          y2="0%"
          gradientTransform={`rotate(${metallicAngle} 0.5 0.5)`}
        >
          <MetallicStops
            color={metallicColor}
            rainbow={metallicRainbow}
          />
        </linearGradient>

        <mask
          id={`${uid}-frame`}
          maskUnits="userSpaceOnUse"
          x="0"
          y="0"
          width="750"
          height="1050"
        >
          <rect width="750" height="1050" fill="white" />
          <rect x="16" y="21" width="130" height="130" fill="black" />

          {hasLogo && (
            <rect
              x="600"
              y="21"
              width="130"
              height="130"
              fill="black"
            />
          )}

          <rect x="347" y="968" width="56" height="24" fill="black" />
        </mask>

        {shadow("sb", 2)}
        {shadow("ss", 0)}
      </defs>

      <rect
        x="31.5"
        y="35.5"
        width="687"
        height="944"
        rx="23.5"
        fill="none"
        stroke={frameStroke}
        strokeWidth="3"
        filter={`url(#${uid}-sb)`}
        mask={`url(#${uid}-frame)`}
      />

      <circle
        cx="81"
        cy="86"
        r="63.5"
        fill="none"
        stroke={frameStroke}
        strokeWidth="3"
        filter={`url(#${uid}-ss)`}
      />

      <path
        d={sparkle(375, 979.5, 36, 40)}
        fill={metallic ? `url(#${uid}-metallic)` : accent}
        filter={`url(#${uid}-ss)`}
      />
    </svg>
  );
}

// Label tabs
const TAB_X = [34, 153, 296, 439];
const TAB_W = [139, 164, 164, 164];
const TAB_Y = 549;
const TAB_H = 28;

const tabPath = (i: number) => {
  const x = TAB_X[i];
  const w = TAB_W[i];

  return `M${x},${TAB_Y} H${x + w - TAB_H} A${TAB_H},${TAB_H} 0 0 1 ${x + w},${TAB_Y + TAB_H} H${x} Z`;
};

function Tabs({
  uid,
  colors,
}: {
  uid: string;
  colors: string[];
}) {
  const idx = colors.map((_, i) => i);

  return (
    <svg
      className="card__svg"
      width="750"
      height="1050"
      viewBox="0 0 750 1050"
    >
      <defs>
        {idx.slice(1).map(k => (
          <mask
            key={k}
            id={`${uid}-tab-${k}`}
            maskUnits="userSpaceOnUse"
            x="0"
            y="0"
            width="750"
            height="1050"
          >
            <rect width="750" height="1050" fill="white" />
            <path
              d={tabPath(k - 1)}
              fill="black"
              stroke="black"
              strokeWidth="6"
              strokeLinejoin="round"
            />
          </mask>
        ))}
      </defs>

      {[...idx].reverse().map(k => (
        <path
          key={k}
          d={tabPath(k)}
          fill={colors[k]}
          mask={k > 0 ? `url(#${uid}-tab-${k})` : undefined}
        />
      ))}
    </svg>
  );
}

// Rarity stars
function Stars({
  uid,
  count,
  accent,
  metallic = false,
  metallicColor = "#c6d1df",
  metallicRainbow = false,
  metallicAngle = 110,
}: {
  uid: string;
  count: number;
  accent: string;
  metallic?: boolean;
  metallicColor?: string;
  metallicRainbow?: boolean;
  metallicAngle?: number;
}) {
  return (
    <svg
      className="card__svg"
      width="750"
      height="1050"
      viewBox="0 0 750 1050"
    >
      {metallic && (
        <defs>
          <linearGradient
            id={`${uid}-star-metallic`}
            x1="0%"
            y1="0%"
            x2="100%"
            y2="0%"
            gradientTransform={`rotate(${metallicAngle} 0.5 0.5)`}
          >
            <MetallicStops
              color={metallicColor}
              rainbow={metallicRainbow}
            />
          </linearGradient>
        </defs>
      )}

      {Array.from({ length: count }, (_, i) => (
        <path
          key={i}
          d={sparkle(
            674 - 48 * (count - 1 - i),
            627,
            36,
            54,
            0.14
          )}
          fill={
            metallic
              ? `url(#${uid}-star-metallic)`
              : accent
          }
        />
      ))}
    </svg>
  );
}

export function CardFace({
  card,
  artUrl,
  logoUrl,
  metallic = false,
  metallicColor = "#c6d1df",
  metallicAngle = 110,
  metallicRainbow = false,
  metallicTargets = ["border", "text"],
}: FaceProps) {
  const accent = card.accent ?? DEFAULT_ACCENT;
  const shade = resolveShade(card.shade, accent);
  const textColor = card.textColor ?? accent;
  const descColor = card.descColor ?? "#FFFFFF";
  const starColor = card.starColor ?? accent;
  const nameBg = resolveNameBg(card.nameBg, accent, textColor);

  const uid = "c" + card.id.replace(/[^a-zA-Z0-9]/g, "");
  const hasLogo = !!logoUrl;

  const labels = normalizeLabels(card.labels).filter(
    l => l.text.trim()
  );

  const art = artLayout(card);

  const creator = [
    card.creatorName,
    card.year ? `@${card.year}` : "",
  ].filter(Boolean).join(" ");

  const descKey =
    `${card.description ?? ""}|${card.flavourText ?? ""}`;

  // Independent metallic targets
  const metallicBorder =
    metallic && metallicTargets.includes("border");

  const metallicTextEnabled =
    metallic && metallicTargets.includes("text");

  const metallicStars =
    metallic && metallicTargets.includes("stars");

  const metallicDescription =
    metallic && metallicTargets.includes("description");

  const metallicStats =
    metallic && metallicTargets.includes("stats");

  const metallicText = metallicTextEnabled
    ? `card__metallic-text ${metallicRainbow ? "rainbow" : ""}`
    : undefined;

  const metallicDescriptionClass = metallicDescription
    ? `card__metallic-text ${metallicRainbow ? "rainbow" : ""}`
    : undefined;

  const metallicStatsClass = metallicStats
    ? `card__metallic-text ${metallicRainbow ? "rainbow" : ""}`
    : undefined;

  return (
    <div
      className="card"
      style={{
        "--metallic-color": metallicColor,
        "--metal-angle": `${metallicAngle}deg`,
      } as CSSProperties}
    >
      <div className="card__art">
        {artUrl ? (
          <img
            src={artUrl}
            alt=""
            draggable={false}
            style={{
              left: art.left,
              top: art.top,
              width: art.w,
              height: art.h,
            }}
          />
        ) : (
          <span>Insert image</span>
        )}
      </div>

      <div
        className="card__shade"
        style={{ background: shadeGradient(shade) }}
      />

      <div
        className="card__nameholder"
        style={{ background: holderGradient(nameBg) }}
      />

      <Frame
        uid={uid}
        accent={accent}
        hasLogo={hasLogo}
        metallic={metallicBorder}
        metallicColor={metallicColor}
        metallicAngle={metallicAngle}
        metallicRainbow={metallicRainbow}
      />

      {labels.length > 0 && (
        <Tabs
          uid={uid}
          colors={labels.map(l => l.bg)}
        />
      )}

      <Stars
        uid={uid}
        count={card.rarity}
        accent={starColor}
        metallic={metallicStars}
        metallicColor={metallicColor}
        metallicRainbow={metallicRainbow}
        metallicAngle={metallicAngle}
      />

      {hasLogo && (
        <div className="card__logo">
          <img src={logoUrl} alt="" />
        </div>
      )}

      {/* Card number */}
      {card.number != null && (
        <FitText
          className={metallicText}
          deps={String(card.number)}
          left={33}
          top={36}
          width={96}
          height={100}
          max={80}
          min={24}
          style={{
            color: accent,
            textAlign: "center",
            fontWeight: 400,
            textShadow: SHADOW_TEXT,
          }}
        >
          {card.number}
        </FitText>
      )}

      {/* Labels */}
      {labels.map((l, i) => {
        const start =
          i === 0
            ? TAB_X[0] + 8
            : TAB_X[i - 1] + TAB_W[i - 1] + 4;

        const end = TAB_X[i] + TAB_W[i] - 14;

        return (
          <FitText
            key={`t${i}`}
            className={metallicText}
            deps={l.text}
            left={start}
            top={TAB_Y}
            width={end - start}
            height={TAB_H}
            max={24}
            min={10}
            style={{
              color: l.color,
              textAlign: "center",
              fontWeight: 400,
            }}
          >
            {l.text}
          </FitText>
        );
      })}

      {/* Card name */}
      <FitText
        className={metallicText}
        deps={card.name}
        left={44}
        top={580}
        width={410}
        height={68}
        max={36}
        min={14}
        style={{
          color: textColor,
          fontWeight: 500,
          textAlign: "left",
          textShadow: SHADOW_TEXT,
        }}
      >
        {card.name}
      </FitText>

      {/* Subtitle */}
      {card.subtitle && (
        <FitText
          className={metallicText}
          deps={card.subtitle}
          left={44}
          top={639}
          width={410}
          height={28}
          max={24}
          min={12}
          style={{
            color: textColor,
            fontWeight: 500,
            fontStyle: "italic",
            textAlign: "left",
            textShadow: SHADOW_TEXT,
          }}
        >
          {card.subtitle}
        </FitText>
      )}

      {/* HP and ATK */}
      {(card.hp != null || card.attack != null) && (
        <>
          {card.hp != null && (
            <FitText
              className={metallicStatsClass}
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
              className={metallicStatsClass}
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

      {/* Description and flavour text */}
      {(card.description || card.flavourText) && (
        <FitText
          className={metallicDescriptionClass}
          deps={descKey}
          left={72}
          top={card.hp != null || card.attack != null ? 730 : 707}
          width={605}
          height={card.hp != null || card.attack != null ? 225 : 248}
          max={24}
          min={11}
          multiline
          style={{
            color: descColor,
            textAlign: "center",
            fontWeight: 400,
            textShadow: SHADOW_TEXT,
          }}
        >
          {card.description && (
            <div>{card.description}</div>
          )}

          {card.flavourText && (
            <div
              style={{
                fontStyle: "italic",
                marginTop: card.description ? 10 : 0,
              }}
            >
              {card.flavourText}
            </div>
          )}
        </FitText>
      )}

      {/* Creator */}
      {creator && (
        <FitText
          className={metallicText}
          deps={creator}
          left={35}
          top={995}
          width={300}
          height={36}
          max={20}
          min={10}
          style={{
            color: "#FFFFFF",
            fontWeight: 400,
            textAlign: "left",
          }}
        >
          {creator}
        </FitText>
      )}

      {/* Artist */}
      {card.artistName && (
        <FitText
          className={metallicText}
          deps={card.artistName}
          left={420}
          top={995}
          width={300}
          height={36}
          max={20}
          min={10}
          style={{
            color: "#FFFFFF",
            fontWeight: 400,
            textAlign: "right",
          }}
        >
          {card.artistName}
        </FitText>
      )}
    </div>
  );
}

export function CardBackFace({
  backUrl,
}: {
  backUrl?: string;
}) {
  return (
    <div className="cardback">
      {backUrl ? (
        <img src={backUrl} alt="" />
      ) : (
        <span>No back design</span>
      )}
    </div>
  );
}
