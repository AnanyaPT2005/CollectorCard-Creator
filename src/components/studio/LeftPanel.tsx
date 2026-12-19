import { useRef } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import type { Card, CardLabel, LabelPreset, Rarity } from "../../types/card";
import { db } from "../../db/db";
import { storeImage, readSize } from "../../utils/assets";
import { DEFAULT_ACCENT, DEFAULT_SHADE, normalizeLabels } from "../../utils/cardStyle";

interface Props {
  card: Card;
  onChange: (card: Card) => void;
  collectionName: string;
  onCollectionBackChange: (assetId: string) => void;
}

const field: React.CSSProperties = { display: "flex", flexDirection: "column", gap: 4, marginBottom: 16 };
const row: React.CSSProperties = { display: "flex", gap: 8, alignItems: "center" };

export default function LeftPanel({ card, onChange, collectionName, onCollectionBackChange }: Props) {
  const set = (patch: Partial<Card>) => onChange({ ...card, ...patch });
  const artInput = useRef<HTMLInputElement>(null);
  const logoInput = useRef<HTMLInputElement>(null);

  const slots = normalizeLabels(card.labels);
  const presets: LabelPreset[] = useLiveQuery(() => db.labelPresets.toArray(), []) ?? [];

  const setLabel = (i: number, patch: Partial<CardLabel>) =>
    set({ labels: slots.map((l, j) => (j === i ? { ...l, ...patch } : l)) });

  async function savePreset(l: CardLabel) {
    if (!l.text.trim()) return;
    const dup = presets.some(p => p.text === l.text && p.bg === l.bg && p.color === l.color);
    if (!dup) await db.labelPresets.add({ id: crypto.randomUUID(), ...l, text: l.text.trim() });
  }

  function applyPreset(p: LabelPreset) {
    let i = slots.findIndex(l => !l.text.trim());
    if (i === -1) i = 3; // all full: replace the last one
    setLabel(i, { text: p.text, bg: p.bg, color: p.color });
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
    <div style={{ width: 300, flexShrink: 0 }}>
      <div style={field}>
        <label>Rarity</label>
        <div style={{ display: "flex", gap: 4 }}>
          {([1, 2, 3, 4, 5] as Rarity[]).map(r => (
            <button
              key={r}
              onClick={() => set({ rarity: r })}
              style={{ fontWeight: card.rarity === r ? "bold" : "normal", flex: 1 }}
            >
              {r}★
            </button>
          ))}
        </div>
      </div>

      <div style={field}>
        <label>Colors</label>
        <div style={row}>
          <input
            type="color"
            value={card.accent ?? DEFAULT_ACCENT}
            onChange={e => set({ accent: e.target.value })}
          />
          <span style={{ flex: 1 }}>Accent (border, stars, text)</span>
          <button onClick={() => set({ accent: undefined })}>Reset</button>
        </div>
        <div style={row}>
          <input
            type="color"
            value={card.shade ?? DEFAULT_SHADE}
            onChange={e => set({ shade: e.target.value })}
          />
          <span style={{ flex: 1 }}>Description gradient</span>
          <button onClick={() => set({ shade: undefined })}>Reset</button>
        </div>
      </div>

      <div style={field}>
        <label>Card image</label>
        <input ref={artInput} type="file" accept="image/png,image/jpeg,image/webp" onChange={handleArt} style={{ display: "none" }} />
        <button onClick={() => artInput.current?.click()}>
          {card.artAssetId ? "Replace image" : "Insert image"}
        </button>
        <small>
          Recommended: 750 × 1050 px (5:7) at minimum, ideally 1500 × 2100 px at 300 DPI. PNG, JPG or WebP.
        </small>
        {card.artAssetId && (
          <div style={{ display: "flex", flexDirection: "column", gap: 4, marginTop: 6 }}>
            <small>Tip: drag the card to move the image.</small>
            <label>Zoom: {(card.artZoom ?? 1).toFixed(2)}×</label>
            <input type="range" min={1} max={3} step={0.05} value={card.artZoom ?? 1}
              onChange={e => set({ artZoom: Number(e.target.value) })} />
            <label>Horizontal position</label>
            <input type="range" min={0} max={100} step={0.5} value={card.artX ?? 50}
              onChange={e => set({ artX: Number(e.target.value) })} />
            <label>Vertical position</label>
            <input type="range" min={0} max={100} step={0.5} value={card.artY ?? 50}
              onChange={e => set({ artY: Number(e.target.value) })} />
            <button onClick={() => set({ artZoom: 1, artX: 50, artY: 50 })}>Reset crop</button>
          </div>
        )}
      </div>

      <div style={field}>
        <label>Logo (optional, top right)</label>
        <input ref={logoInput} type="file" accept="image/png,image/jpeg,image/webp" onChange={handleLogo} style={{ display: "none" }} />
        <div style={row}>
          <button onClick={() => logoInput.current?.click()}>
            {card.logoAssetId ? "Replace logo" : "Insert logo"}
          </button>
          {card.logoAssetId && <button onClick={() => set({ logoAssetId: undefined })}>Remove</button>}
        </div>
        <small>Square transparent PNG, about 200 × 200 px. Without a logo the border is closed.</small>
      </div>

      <div style={field}>
        <label>Card No. (top left)</label>
        <input
          type="number"
          value={card.number ?? ""}
          onChange={e => set({ number: e.target.value ? Number(e.target.value) : undefined })}
        />
      </div>

      <div style={field}>
        <label>Labels (optional, up to 4)</label>
        {slots.map((l, i) => (
          <div key={i} style={row}>
            <input
              style={{ flex: 1, minWidth: 0 }}
              value={l.text}
              placeholder={i === 0 ? "e.g. Element" : i === 1 ? "e.g. Class" : `Label ${i + 1}`}
              onChange={e => setLabel(i, { text: e.target.value })}
            />
            <input type="color" title="Label holder color" value={l.bg}
              onChange={e => setLabel(i, { bg: e.target.value })} />
            <input type="color" title="Label font color" value={l.color}
              onChange={e => setLabel(i, { color: e.target.value })} />
            <button title="Save this label for reuse" onClick={() => savePreset(l)}>💾</button>
          </div>
        ))}
        <small>Colors: left = label holder, right = font.</small>

        {presets.length > 0 && (
          <>
            <label style={{ marginTop: 6 }}>Saved labels (click to use)</label>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {presets.map(p => (
                <span key={p.id} style={{ display: "inline-flex", border: "1px solid #888", borderRadius: 4, overflow: "hidden" }}>
                  <button
                    onClick={() => applyPreset(p)}
                    style={{ background: p.bg, color: p.color, border: "none", padding: "2px 8px", cursor: "pointer" }}
                  >
                    {p.text}
                  </button>
                  <button
                    title="Delete saved label"
                    onClick={() => db.labelPresets.delete(p.id)}
                    style={{ border: "none", padding: "2px 6px", cursor: "pointer" }}
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          </>
        )}
      </div>

      <div style={field}>
        <label>Back design (this card only)</label>
        <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleBack} />
        {card.backAssetId && (
          <button onClick={() => set({ backAssetId: undefined })}>Remove (use collection back)</button>
        )}
      </div>

      <div style={field}>
        <label>Back design (default for whole collection)</label>
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={handleCollectionBack}
          disabled={!collectionName.trim()}
        />
        {!collectionName.trim() && <small>Enter a collection first.</small>}
      </div>
    </div>
  );
}