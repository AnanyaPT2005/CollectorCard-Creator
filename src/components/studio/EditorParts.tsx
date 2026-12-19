import { useRef, useState, type ReactNode } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import type { Card, CardLabel, Collection, LabelPreset, Rarity } from "../../types/card";
import { db } from "../../db/db";
import { storeImage, readSize } from "../../utils/assets";
import { DEFAULT_ACCENT, normalizeLabels, resolveNameBg, resolveShade } from "../../utils/cardStyle";

export type SetCard = (patch: Partial<Card>) => void;
interface P { card: Card; set: SetCard }

const IMG = "image/png,image/jpeg,image/webp";

function ColorRow({ label, value, note, onPick, actions }: {
  label: string; value: string; note: string; onPick: (v: string) => void; actions: ReactNode;
}) {
  return (
    <div className="field">
      <label>{label}</label>
      <div className="row">
        <input type="color" value={value} onChange={e => onPick(e.target.value)} />
        <span className="grow mono">{note}</span>
        {actions}
      </div>
    </div>
  );
}

export function RarityField({ card, set }: P) {
  return (
    <div className="field">
      <label>Rarity</label>
      <div className="seg">
        {([1, 2, 3, 4, 5] as Rarity[]).map(r => (
          <button key={r} className={card.rarity === r ? "active" : ""} onClick={() => set({ rarity: r })}>
            {r}★
          </button>
        ))}
      </div>
    </div>
  );
}

// accent, stars, name holder, description gradient
export function ColorFields({ card, set }: P) {
  const accent = card.accent ?? DEFAULT_ACCENT;
  const textColor = card.textColor ?? accent;
  return (
    <>
      <ColorRow
        label="Accent (border, number, bottom star)" value={accent} note={accent.toUpperCase()}
        onPick={v => set({ accent: v })}
        actions={<button className="small" onClick={() => set({ accent: undefined })}>Reset</button>}
      />
      <ColorRow
        label="Rarity stars" value={card.starColor ?? accent}
        note={card.starColor ? card.starColor.toUpperCase() : "Same as accent"}
        onPick={v => set({ starColor: v })}
        actions={<button className="small" onClick={() => set({ starColor: undefined })}>Reset</button>}
      />
      <ColorRow
        label="Name holder" value={resolveNameBg(card.nameBg, accent, textColor)}
        note={card.nameBg ? card.nameBg.toUpperCase() : "Auto from accent"}
        onPick={v => set({ nameBg: v })}
        actions={
          <button className={`small ${!card.nameBg ? "active" : ""}`} onClick={() => set({ nameBg: undefined })}>
            Auto
          </button>
        }
      />
      <ColorRow
        label="Description gradient" value={resolveShade(card.shade, accent)}
        note={card.shade === "auto" ? "Auto from accent" : card.shade ? card.shade.toUpperCase() : "Black"}
        onPick={v => set({ shade: v })}
        actions={
          <>
            <button className={`small ${!card.shade ? "active" : ""}`} onClick={() => set({ shade: undefined })}>Black</button>
            <button className={`small ${card.shade === "auto" ? "active" : ""}`} onClick={() => set({ shade: "auto" })}>Auto</button>
          </>
        }
      />
    </>
  );
}

// name/subtitle text and description/flavour text
export function TextColorFields({ card, set }: P) {
  const accent = card.accent ?? DEFAULT_ACCENT;
  return (
    <>
      <ColorRow
        label="Name & subtitle text" value={card.textColor ?? accent}
        note={card.textColor ? card.textColor.toUpperCase() : "Same as accent"}
        onPick={v => set({ textColor: v })}
        actions={<button className="small" onClick={() => set({ textColor: undefined })}>Reset</button>}
      />
      <ColorRow
        label="Description & flavour text" value={card.descColor ?? "#FFFFFF"}
        note={(card.descColor ?? "#FFFFFF").toUpperCase()}
        onPick={v => set({ descColor: v })}
        actions={<button className="small" onClick={() => set({ descColor: undefined })}>Reset</button>}
      />
    </>
  );
}

export function ImageFields({ card, set }: P) {
  const input = useRef<HTMLInputElement>(null);

  async function handleArt(e: React.ChangeEvent<HTMLInputElement>) {
    const el = e.target;
    const file = el.files?.[0];
    if (file) {
      const size = await readSize(file);
      const id = await storeImage(file);
      set({ artAssetId: id, artW: size.w, artH: size.h, artZoom: 1, artX: 50, artY: 50 });
    }
    el.value = "";
  }

  return (
    <>
      <input ref={input} type="file" accept={IMG} onChange={handleArt} hidden />
      <button className="primary" onClick={() => input.current?.click()}>
        {card.artAssetId ? "Replace image" : "Insert image"}
      </button>
      <small>
        Recommended: 750 × 1050 px (5:7) at minimum, ideally 1500 × 2100 px at 300 DPI. PNG, JPG or WebP.
      </small>
      {card.artAssetId && (
        <div className="field">
          <label>Zoom: {(card.artZoom ?? 1).toFixed(2)}×</label>
          <input
            type="range" min={1} max={3} step={0.05} value={card.artZoom ?? 1}
            onChange={e => set({ artZoom: Number(e.target.value) })}
          />
          <small>Drag the card to move the image. On a touch screen, pinch to zoom.</small>
          <button className="small" onClick={() => set({ artZoom: 1, artX: 50, artY: 50 })}>
            Reset zoom & position
          </button>
        </div>
      )}
    </>
  );
}

export function LogoField({ card, set }: P) {
  const input = useRef<HTMLInputElement>(null);

  async function handleLogo(e: React.ChangeEvent<HTMLInputElement>) {
    const el = e.target;
    const file = el.files?.[0];
    if (file) set({ logoAssetId: await storeImage(file) });
    el.value = "";
  }

  return (
    <>
      <input ref={input} type="file" accept={IMG} onChange={handleLogo} hidden />
      <div className="row">
        <button className="grow" onClick={() => input.current?.click()}>
          {card.logoAssetId ? "Replace logo" : "Insert logo"}
        </button>
        {card.logoAssetId && <button onClick={() => set({ logoAssetId: undefined })}>Remove</button>}
      </div>
      <small>Square transparent PNG, about 200 × 200 px. Without a logo the border is closed.</small>
    </>
  );
}

export function NumberField({ card, set }: P) {
  return (
    <div className="field">
      <label>Card number (top left)</label>
      <input
        type="number" value={card.number ?? ""} placeholder="e.g. 1"
        onChange={e => set({ number: e.target.value ? Number(e.target.value) : undefined })}
      />
    </div>
  );
}

export function LabelsFields({ card, set }: P) {
  const [msg, setMsg] = useState("");
  const slots = normalizeLabels(card.labels);
  const presets: LabelPreset[] = useLiveQuery(() => db.labelPresets.toArray(), []) ?? [];

  const setLabel = (i: number, patch: Partial<CardLabel>) =>
    set({ labels: slots.map((l, j) => (j === i ? { ...l, ...patch } : l)) });

  const applyPreset = (i: number, p: LabelPreset) => setLabel(i, { text: p.text, bg: p.bg, color: p.color });

  function applyToFreeSlot(p: LabelPreset) {
    let i = slots.findIndex(l => !l.text.trim());
    if (i === -1) i = 3;
    applyPreset(i, p);
  }

  async function savePreset(l: CardLabel) {
    const text = l.text.trim();
    if (!text) return;
    try {
      const all = await db.labelPresets.toArray();
      if (all.some(p => p.text === text && p.bg === l.bg && p.color === l.color)) {
        setMsg("Already saved");
      } else {
        await db.labelPresets.add({ id: crypto.randomUUID(), text, bg: l.bg, color: l.color });
        setMsg("Saved ✓");
      }
    } catch (err) {
      console.error(err);
      setMsg("Could not save: " + (err as Error).message);
    }
    setTimeout(() => setMsg(""), 3000);
  }

  return (
    <>
      {slots.map((l, i) => (
        <div key={i} className="labelrow">
          <input
            value={l.text}
            placeholder={i === 0 ? "e.g. Element" : i === 1 ? "e.g. Class" : `Label ${i + 1}`}
            onChange={e => setLabel(i, { text: e.target.value })}
          />
          <div className="row">
            <input type="color" title="Label holder color" value={l.bg} onChange={e => setLabel(i, { bg: e.target.value })} />
            <input type="color" title="Label font color" value={l.color} onChange={e => setLabel(i, { color: e.target.value })} />
            <select
              className="grow" value=""
              onChange={e => {
                const p = presets.find(x => x.id === e.target.value);
                if (p) applyPreset(i, p);
              }}
            >
              <option value="">{presets.length ? "Use saved…" : "No saved labels"}</option>
              {presets.map(p => <option key={p.id} value={p.id}>{p.text}</option>)}
            </select>
            <button className="small" disabled={!l.text.trim()} onClick={() => savePreset(l)}>Save</button>
          </div>
        </div>
      ))}
      <small>Colors: first = label holder, second = font. "Save" keeps the label for all your cards.</small>
      {msg && <small>{msg}</small>}

      <div className="field">
        <label>Saved labels ({presets.length})</label>
        {presets.length === 0 ? (
          <small>None yet. Type a label, pick its colors and press Save.</small>
        ) : (
          <div className="chips">
            {presets.map(p => (
              <span key={p.id} className="chip">
                <button title="Add to the first empty slot" style={{ background: p.bg, color: p.color }} onClick={() => applyToFreeSlot(p)}>
                  {p.text}
                </button>
                <button className="chip__x" title="Delete saved label" onClick={() => db.labelPresets.delete(p.id)}>×</button>
              </span>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

export function BackFields({ card, set, collectionName, onCollectionBackChange }: P & {
  collectionName: string; onCollectionBackChange: (id: string) => void;
}) {
  async function handleBack(e: React.ChangeEvent<HTMLInputElement>) {
    const el = e.target;
    const file = el.files?.[0];
    if (file) set({ backAssetId: await storeImage(file) });
    el.value = "";
  }
  async function handleCollectionBack(e: React.ChangeEvent<HTMLInputElement>) {
    const el = e.target;
    const file = el.files?.[0];
    if (file) onCollectionBackChange(await storeImage(file));
    el.value = "";
  }

  return (
    <>
      <div className="field">
        <label>This card only</label>
        <input type="file" accept={IMG} onChange={handleBack} />
        {card.backAssetId && (
          <button className="small" onClick={() => set({ backAssetId: undefined })}>Remove (use collection back)</button>
        )}
      </div>
      <div className="field">
        <label>Default for the whole collection</label>
        <input type="file" accept={IMG} onChange={handleCollectionBack} disabled={!collectionName.trim()} />
        {!collectionName.trim() && <small>Enter a collection first.</small>}
      </div>
    </>
  );
}

export function TextFields({ card, set, collections, collectionName, onCollectionNameChange }: P & {
  collections: Collection[]; collectionName: string; onCollectionNameChange: (n: string) => void;
}) {
  return (
    <>
      <div className="field">
        <label>Name</label>
        <input value={card.name} onChange={e => set({ name: e.target.value })} />
      </div>
      <div className="field">
        <label>Subtitle (optional)</label>
        <input value={card.subtitle ?? ""} onChange={e => set({ subtitle: e.target.value })} />
      </div>
            <div className="field">
        <label>HP (optional)</label>
        <input
          type="number"
          min={0}
          step={1}
          value={card.hp ?? ""}
          placeholder="e.g. 120"
          onChange={e => set({
            hp: e.target.value === "" ? undefined : Number(e.target.value)
          })}
        />
      </div>

      <div className="field">
        <label>ATK (optional)</label>
        <input
          type="number"
          min={0}
          step={1}
          value={card.attack ?? ""}
          placeholder="e.g. 85"
          onChange={e => set({
            attack: e.target.value === "" ? undefined : Number(e.target.value)
          })}
        />
      </div>
      <div className="field">
        <label>Collection</label>
        <input
          list="collection-list" value={collectionName} placeholder="Pick one or type a new name"
          onChange={e => onCollectionNameChange(e.target.value)}
        />
        <datalist id="collection-list">
          {collections.map(c => <option key={c.id} value={c.name} />)}
        </datalist>
      </div>
      <div className="field">
        <label>Description</label>
        <textarea rows={4} value={card.description ?? ""} onChange={e => set({ description: e.target.value })} />
      </div>
      <div className="field">
        <label>Flavour text</label>
        <textarea rows={3} value={card.flavourText ?? ""} onChange={e => set({ flavourText: e.target.value })} />
      </div>
      <div className="field">
        <label>Artist (bottom right)</label>
        <input value={card.artistName ?? ""} onChange={e => set({ artistName: e.target.value })} />
      </div>
      <div className="field">
        <label>Creator (bottom left)</label>
        <input value={card.creatorName ?? ""} onChange={e => set({ creatorName: e.target.value })} />
      </div>
      <div className="field">
        <label>Date (year)</label>
        <input
          type="number" value={card.year ?? ""}
          onChange={e => set({ year: e.target.value ? Number(e.target.value) : undefined })}
        />
      </div>
    </>
  );
}