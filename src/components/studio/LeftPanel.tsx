import { useRef } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import type { Card, CardLabel, LabelPreset, Rarity } from "../../types/card";
import { db } from "../../db/db";
import { storeImage, readSize } from "../../utils/assets";
import { DEFAULT_ACCENT, normalizeLabels, resolveNameBg, resolveShade } from "../../utils/cardStyle";
import Section from "../common/Section";

interface Props {
  card: Card;
  onChange: (card: Card) => void;
  collectionName: string;
  onCollectionBackChange: (assetId: string) => void;
}

export default function LeftPanel({ card, onChange, collectionName, onCollectionBackChange }: Props) {
  const set = (patch: Partial<Card>) => onChange({ ...card, ...patch });
  const artInput = useRef<HTMLInputElement>(null);
  const logoInput = useRef<HTMLInputElement>(null);

  const accent = card.accent ?? DEFAULT_ACCENT;
    const textColor = card.textColor ?? accent;
  const slots = normalizeLabels(card.labels);
  const presets: LabelPreset[] = useLiveQuery(() => db.labelPresets.toArray(), []) ?? [];

  const setLabel = (i: number, patch: Partial<CardLabel>) =>
    set({ labels: slots.map((l, j) => (j === i ? { ...l, ...patch } : l)) });

  async function savePreset(l: CardLabel) {
    const text = l.text.trim();
    if (!text) return;
    const dup = presets.some(p => p.text === text && p.bg === l.bg && p.color === l.color);
    if (!dup) await db.labelPresets.add({ id: crypto.randomUUID(), text, bg: l.bg, color: l.color });
  }

  const applyPreset = (i: number, p: LabelPreset) =>
    setLabel(i, { text: p.text, bg: p.bg, color: p.color });

  function applyToFreeSlot(p: LabelPreset) {
    let i = slots.findIndex(l => !l.text.trim());
    if (i === -1) i = 3; // all full: replace the last one
    applyPreset(i, p);
  }

  async function handleArt(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.target;
    const file = input.files?.[0];
    if (file) {
      const size = await readSize(file);
      const id = await storeImage(file);
      set({ artAssetId: id, artW: size.w, artH: size.h, artZoom: 1, artX: 50, artY: 50 });
    }
    input.value = "";
  }

  async function handleLogo(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.target;
    const file = input.files?.[0];
    if (file) set({ logoAssetId: await storeImage(file) });
    input.value = "";
  }

  async function handleBack(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.target;
    const file = input.files?.[0];
    if (file) set({ backAssetId: await storeImage(file) });
    input.value = "";
  }

  async function handleCollectionBack(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.target;
    const file = input.files?.[0];
    if (file) onCollectionBackChange(await storeImage(file));
    input.value = "";
  }

  return (
    <div className="panel">
      <div className="panel__title">Style</div>

      <Section title="Rarity & colors">
        <div className="field">
          <label>Rarity</label>
          <div className="seg">
            {([1, 2, 3, 4, 5] as Rarity[]).map(r => (
              <button
                key={r}
                className={card.rarity === r ? "active" : ""}
                onClick={() => set({ rarity: r })}
              >
                {r}★
              </button>
            ))}
          </div>
        </div>

        <div className="field">
          <label>Accent (border, stars, text)</label>
          <div className="row">
            <input type="color" value={accent} onChange={e => set({ accent: e.target.value })} />
            <span className="grow mono">{accent.toUpperCase()}</span>
            <button className="small" onClick={() => set({ accent: undefined })}>Reset</button>
          </div>
        </div>
                <div className="field">
          <label>Name & subtitle text</label>
          <div className="row">
            <input type="color" value={textColor} onChange={e => set({ textColor: e.target.value })} />
            <span className="grow mono">{card.textColor ? card.textColor.toUpperCase() : "Same as accent"}</span>
            <button className="small" onClick={() => set({ textColor: undefined })}>Reset</button>
          </div>
        </div>

        <div className="field">
          <label>Name holder</label>
          <div className="row">
            <input
              type="color"
              value={resolveNameBg(card.nameBg, accent, textColor)}
              onChange={e => set({ nameBg: e.target.value })}
            />
            <span className="grow mono">{card.nameBg ? card.nameBg.toUpperCase() : "Auto from accent"}</span>
            <button
              className={`small ${!card.nameBg ? "active" : ""}`}
              onClick={() => set({ nameBg: undefined })}
            >
              Auto
            </button>
          </div>
        </div>

        <div className="field">
          <label>Description gradient</label>
          <div className="row">
            <input
              type="color"
              value={resolveShade(card.shade, accent)}
              onChange={e => set({ shade: e.target.value })}
            />
            <span className="grow" />
            <button
              className={`small ${!card.shade ? "active" : ""}`}
              onClick={() => set({ shade: undefined })}
            >
              Black
            </button>
            <button
              className={`small ${card.shade === "auto" ? "active" : ""}`}
              onClick={() => set({ shade: "auto" })}
            >
              Auto
            </button>
          </div>
        </div>
      </Section>

      <Section title="Card image">
        <input ref={artInput} type="file" accept="image/png,image/jpeg,image/webp" onChange={handleArt} hidden />
        <button className="primary" onClick={() => artInput.current?.click()}>
          {card.artAssetId ? "Replace image" : "Insert image"}
        </button>
        <small>
          Recommended: 750 × 1050 px (5:7) at minimum, ideally 1500 × 2100 px at 300 DPI. PNG, JPG or WebP.
        </small>
        {card.artAssetId && (
          <div className="field">
            <label>Zoom: {(card.artZoom ?? 1).toFixed(2)}×</label>
            <input
              type="range" min={1} max={3} step={0.05}
              value={card.artZoom ?? 1}
              onChange={e => set({ artZoom: Number(e.target.value) })}
            />
            <small>Drag the card to move the image.</small>
            <button className="small" onClick={() => set({ artZoom: 1, artX: 50, artY: 50 })}>
              Reset zoom & position
            </button>
          </div>
        )}
      </Section>

      <Section title="Logo (optional)">
        <input ref={logoInput} type="file" accept="image/png,image/jpeg,image/webp" onChange={handleLogo} hidden />
        <div className="row">
          <button className="grow" onClick={() => logoInput.current?.click()}>
            {card.logoAssetId ? "Replace logo" : "Insert logo"}
          </button>
          {card.logoAssetId && <button onClick={() => set({ logoAssetId: undefined })}>Remove</button>}
        </div>
        <small>Square transparent PNG, about 200 × 200 px. Without a logo the border is closed.</small>
      </Section>

      <Section title="Card number">
        <input
          type="number"
          value={card.number ?? ""}
          placeholder="Shown top left"
          onChange={e => set({ number: e.target.value ? Number(e.target.value) : undefined })}
        />
      </Section>

      <Section title="Labels (optional, up to 4)">
        {slots.map((l, i) => (
          <div key={i} className="labelrow">
            <input
              value={l.text}
              placeholder={i === 0 ? "e.g. Element" : i === 1 ? "e.g. Class" : `Label ${i + 1}`}
              onChange={e => setLabel(i, { text: e.target.value })}
            />
            <div className="row">
              <input type="color" title="Label holder color" value={l.bg}
                onChange={e => setLabel(i, { bg: e.target.value })} />
              <input type="color" title="Label font color" value={l.color}
                onChange={e => setLabel(i, { color: e.target.value })} />
              <select
                className="grow"
                value=""
                onChange={e => {
                  const p = presets.find(x => x.id === e.target.value);
                  if (p) applyPreset(i, p);
                }}
              >
                <option value="">{presets.length ? "Use saved…" : "No saved labels"}</option>
                {presets.map(p => <option key={p.id} value={p.id}>{p.text}</option>)}
              </select>
              <button className="small" disabled={!l.text.trim()} onClick={() => savePreset(l)}>
                Save
              </button>
            </div>
          </div>
        ))}
        <small>Colors: first = label holder, second = font. "Save" keeps the label for all your cards.</small>

        <div className="field">
          <label>Saved labels ({presets.length})</label>
          {presets.length === 0 ? (
            <small>None yet. Type a label, pick its colors and press Save.</small>
          ) : (
            <div className="chips">
              {presets.map(p => (
                <span key={p.id} className="chip">
                  <button
                    title="Add to the first empty slot"
                    style={{ background: p.bg, color: p.color }}
                    onClick={() => applyToFreeSlot(p)}
                  >
                    {p.text}
                  </button>
                  <button className="chip__x" title="Delete saved label" onClick={() => db.labelPresets.delete(p.id)}>
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>
      </Section>

      <Section title="Back design" defaultOpen={false}>
        <div className="field">
          <label>This card only</label>
          <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleBack} />
          {card.backAssetId && (
            <button className="small" onClick={() => set({ backAssetId: undefined })}>
              Remove (use collection back)
            </button>
          )}
        </div>
        <div className="field">
          <label>Default for the whole collection</label>
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handleCollectionBack}
            disabled={!collectionName.trim()}
          />
          {!collectionName.trim() && <small>Enter a collection first.</small>}
        </div>
      </Section>
    </div>
  );
}