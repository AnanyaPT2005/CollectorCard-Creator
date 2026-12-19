import { useLayoutEffect, useRef, useState } from "react";
import CardPreview from "./CardPreview";
import Section from "../common/Section";
import {
  RarityField, ColorFields, TextColorFields, ImageFields, LogoField, NumberField,
  LabelsFields, BackFields, TextFields,
} from "./EditorParts";
import type { Card, Collection, Side } from "../../types/card";
import CardFinishFields from "./CardFinishFields";

interface Props {
  card: Card;
  set: (patch: Partial<Card>) => void;
  collections: Collection[];
  previewCollection?: Collection;
  collectionName: string;
  onCollectionNameChange: (n: string) => void;
  onCollectionBackChange: (id: string) => void;
  side: Side;
  onSide: (s: Side) => void;
  onSave: () => void;
  status: string;
  onDownload: () => void;
  onNew: () => void;
  onGallery: () => void;
}

type Tab = "text" | "color" | "image";
const TITLES: Record<Tab, string> = { text: "Text", color: "Color", image: "Image" };

export default function MobileStudio(p: Props) {
  const [tab, setTab] = useState<Tab | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.4);

  // Fit the card into the free space between the top bar and the bottom panel
  useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const r = el.getBoundingClientRect();
      setScale(Math.max(0.1, Math.min((r.width - 16) / 750, (r.height - 16) / 1050)));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div className="mobile">
      <div className="mtop">
        <button className="primary" onClick={p.onSave}>{p.status || "Save"}</button>
        <button onClick={p.onDownload} title="Download PNG">⬇ PNG</button>
        <div className="seg">
          <button className={p.side === "front" ? "active" : ""} onClick={() => p.onSide("front")}>Front</button>
          <button className={p.side === "back" ? "active" : ""} onClick={() => p.onSide("back")}>Back</button>
        </div>
        <button onClick={p.onNew} title="New card">＋</button>
        <button onClick={p.onGallery}>Gallery</button>
      </div>

      <div className="mstage" ref={stage}>
        <CardPreview
          card={p.card}
          collection={p.previewCollection}
          side={p.side}
          flippable
          scale={scale}
          pan={tab === "image"}
          onArtChange={p.set}
        />
      </div>

      <div className="mbottom">
        {tab === null ? (
          <div className="mtabs">
            <button onClick={() => setTab("text")}><b>Aa</b>Text</button>
            <button onClick={() => setTab("color")}><b>🎨</b>Color</button>
            <button onClick={() => setTab("image")}><b>🖼️</b>Image</button>
          </div>
        ) : (
          <div className="msheet">
            <div className="msheet__head">
              <button onClick={() => setTab(null)}>← Back</button>
              <strong>{TITLES[tab]}</strong>
            </div>
            <div className="msheet__body">
              {tab === "text" && (
                <>
                  <RarityField card={p.card} set={p.set} />
                  <TextFields
                    card={p.card} set={p.set} collections={p.collections}
                    collectionName={p.collectionName} onCollectionNameChange={p.onCollectionNameChange}
                  />
                  <NumberField card={p.card} set={p.set} />
                  <TextColorFields card={p.card} set={p.set} />
                  <Section title="Labels" defaultOpen={false}>
                    <LabelsFields card={p.card} set={p.set} />
                  </Section>
                </>
              )}
              {tab === "color" && <ColorFields card={p.card} set={p.set} />}
              {tab === "image" && (
                <>
                  <ImageFields card={p.card} set={p.set} />
                  {tab === "image" && (
  <>
    <ImageFields card={p.card} set={p.set} />

    <Section title="Card finish (optional)" defaultOpen={false}>
      <CardFinishFields card={p.card} set={p.set} />
    </Section>

    <Section title="Logo" defaultOpen={false}>
      <LogoField card={p.card} set={p.set} />
    </Section>

    <Section title="Back design" defaultOpen={false}>
      <BackFields
        card={p.card}
        set={p.set}
        collectionName={p.collectionName}
        onCollectionBackChange={p.onCollectionBackChange}
      />
    </Section>
  </>
)}
                  <Section title="Logo" defaultOpen={false}>
                    <LogoField card={p.card} set={p.set} />
                  </Section>
                  <Section title="Back design" defaultOpen={false}>
                    <BackFields
                      card={p.card} set={p.set} collectionName={p.collectionName}
                      onCollectionBackChange={p.onCollectionBackChange}
                    />
                  </Section>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}