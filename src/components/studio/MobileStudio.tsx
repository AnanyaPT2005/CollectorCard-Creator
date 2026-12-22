
import { useLayoutEffect, useRef, useState } from "react";
import CardPreview from "./CardPreview";
import Section from "../common/Section";
import {
  RarityField,
  ColorFields,
  TextColorFields,
  ImageFields,
  LogoField,
  NumberField,
  LabelsFields,
  BackFields,
  TextFields,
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
  onExportHtml: () => void;
}

type Tab = "text" | "style" | "image" | "more";

const TITLES: Record<Tab, string> = {
  text: "Text",
  style: "Style",
  image: "Image",
  more: "More",
};

export default function MobileStudio(p: Props) {
  const [tab, setTab] = useState<Tab | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.4);

  useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;

    const ro = new ResizeObserver(() => {
      const r = el.getBoundingClientRect();

      const nextScale = Math.max(
        0.1,
        Math.min(
          (r.width - 16) / 750,
          (r.height - 16) / 1050
        )
      );

      setScale(nextScale);
    });

    ro.observe(el);

    return () => ro.disconnect();
  }, []);

  return (
    <div className="mobile">
      <div className="mtop">
        <button className="primary" onClick={p.onSave}>
          {p.status || "Save"}
        </button>

        <button onClick={p.onDownload} title="Download PNG">
          ↓ PNG
        </button>
        <button onClick={p.onExportHtml}>
  HTML
</button>

        <div className="seg">
          <button
            className={p.side === "front" ? "active" : ""}
            onClick={() => p.onSide("front")}
          >
            Front
          </button>

          <button
            className={p.side === "back" ? "active" : ""}
            onClick={() => p.onSide("back")}
          >
            Back
          </button>
        </div>

        <button onClick={p.onNew} title="New card">
          +
        </button>

        <button onClick={p.onGallery}>
          Gallery
        </button>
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
            <button onClick={() => setTab("text")}>
              <b>Aa</b>
              Text
            </button>

            <button onClick={() => setTab("style")}>
              <b>◈</b>
              Style
            </button>

            <button onClick={() => setTab("image")}>
              <b>▧</b>
              Image
            </button>

            <button onClick={() => setTab("more")}>
              <b>⋯</b>
              More
            </button>
          </div>
        ) : (
          <div className="msheet">
            <div className="msheet__head">
              <button onClick={() => setTab(null)}>
                ← Back
              </button>

              <strong>{TITLES[tab]}</strong>
            </div>

            <div className="msheet__body">
              {tab === "text" && (
                <>
                  <TextFields
                    card={p.card}
                    set={p.set}
                    collections={p.collections}
                    collectionName={p.collectionName}
                    onCollectionNameChange={
                      p.onCollectionNameChange
                    }
                  />

                  <Section title="Card number">
                    <NumberField
                      card={p.card}
                      set={p.set}
                    />
                  </Section>

                  <Section title="Labels" defaultOpen={false}>
                    <LabelsFields
                      card={p.card}
                      set={p.set}
                    />
                  </Section>
                </>
              )}

              {tab === "style" && (
                <>
                  <Section title="Rarity">
                    <RarityField
                      card={p.card}
                      set={p.set}
                    />
                  </Section>

                  <Section title="Card colours">
                    <ColorFields
                      card={p.card}
                      set={p.set}
                    />
                  </Section>

                  <Section title="Text colours">
                    <TextColorFields
                      card={p.card}
                      set={p.set}
                    />
                  </Section>

                  <Section
                    title="Card finish"
                    defaultOpen={false}
                  >
                    <CardFinishFields
                      card={p.card}
                      set={p.set}
                    />
                  </Section>
                </>
              )}

              {tab === "image" && (
                <>
                  <Section title="Card artwork">
                    <ImageFields
                      card={p.card}
                      set={p.set}
                    />
                  </Section>

                  <Section title="Logo" defaultOpen={false}>
                    <LogoField
                      card={p.card}
                      set={p.set}
                    />
                  </Section>
                </>
              )}

              {tab === "more" && (
                <Section title="Back design">
                  <BackFields
                    card={p.card}
                    set={p.set}
                    collectionName={p.collectionName}
                    onCollectionBackChange={
                      p.onCollectionBackChange
                    }
                  />
                </Section>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
