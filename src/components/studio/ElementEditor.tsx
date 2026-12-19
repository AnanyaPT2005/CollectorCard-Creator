import { useRef } from "react";
import type { Card, Collection, Rarity } from "../../types/card";
import { db } from "../../db/db";

interface Props {
  card: Card;
  onChange: (card: Card) => void;
  collections: Collection[];
  collectionName: string;
  onCollectionNameChange: (name: string) => void;
  onCollectionBackChange: (assetId: string) => void;
}

const field: React.CSSProperties = { display: "flex", flexDirection: "column", gap: 4, marginBottom: 12 };

function readSize(file: File): Promise<{ w: number; h: number }> {
  return new Promise(resolve => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      resolve({ w: img.naturalWidth, h: img.naturalHeight });
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      resolve({ w: 750, h: 1050 });
      URL.revokeObjectURL(url);
    };
    img.src = url;
  });
}

export default function ElementEditor({
  card, onChange, collections, collectionName, onCollectionNameChange, onCollectionBackChange,
}: Props) {
  const set = (patch: Partial<Card>) => onChange({ ...card, ...patch });
  const artInput = useRef<HTMLInputElement>(null);

  const labels = Array.isArray(card.labels) ? card.labels : [];
  const setLabel = (i: number, value: string) => {
    const next = [0, 1, 2, 3].map(j => labels[j] ?? "");
    next[i] = value;
    set({ labels: next });
  };

  async function storeImage(file: File) {
    const id = crypto.randomUUID();
    await db.assets.add({ id, name: file.name, blob: file, mimeType: file.type, createdAt: Date.now() });
    return id;
  }

  async function handleImage(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.target;
    const file = input.files?.[0];
    if (file) {
      const size = await readSize(file);
      const id = await storeImage(file);
      set({ artAssetId: id, artW: size.w, artH: size.h, artZoom: 1, artX: 50, artY: 50 });
    }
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
    <div style={{ width: 320 }}>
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
        <label>Card No. (top left)</label>
        <input
          type="number"
          value={card.number ?? ""}
          onChange={e => set({ number: e.target.value ? Number(e.target.value) : undefined })}
        />
      </div>

      <div style={field}>
        <label>Name</label>
        <input value={card.name} onChange={e => set({ name: e.target.value })} />
      </div>

      <div style={field}>
        <label>Subtitle (optional)</label>
        <input value={card.subtitle ?? ""} onChange={e => set({ subtitle: e.target.value })} />
      </div>

      <div style={field}>
        <label>Collection</label>
        <input
          list="collection-list"
          value={collectionName}
          placeholder="Pick one or type a new name"
          onChange={e => onCollectionNameChange(e.target.value)}
        />
        <datalist id="collection-list">
          {collections.map(c => <option key={c.id} value={c.name} />)}
        </datalist>
      </div>

      <div style={field}>
        <label>Card image</label>
        <input
          ref={artInput}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={handleImage}
          style={{ display: "none" }}
        />
        <button onClick={() => artInput.current?.click()}>
          {card.artAssetId ? "Replace image" : "Insert image"}
        </button>
        <small>
          Recommended: 750 × 1050 px (5:7 ratio) at minimum, ideally 1500 × 2100 px at 300 DPI.
          PNG, JPG or WebP.
        </small>

        {card.artAssetId && (
          <div style={{ display: "flex", flexDirection: "column", gap: 4, marginTop: 6 }}>
            <small>Tip: drag the card preview to move the image.</small>
            <label>Zoom: {(card.artZoom ?? 1).toFixed(2)}×</label>
            <input
              type="range" min={1} max={3} step={0.05}
              value={card.artZoom ?? 1}
              onChange={e => set({ artZoom: Number(e.target.value) })}
            />
            <label>Horizontal position</label>
            <input
              type="range" min={0} max={100} step={0.5}
              value={card.artX ?? 50}
              onChange={e => set({ artX: Number(e.target.value) })}
            />
            <label>Vertical position</label>
            <input
              type="range" min={0} max={100} step={0.5}
              value={card.artY ?? 50}
              onChange={e => set({ artY: Number(e.target.value) })}
            />
            <button onClick={() => set({ artZoom: 1, artX: 50, artY: 50 })}>Reset crop</button>
          </div>
        )}
      </div>

      <div style={field}>
        <label>Labels (optional, up to 4)</label>
        {[0, 1, 2, 3].map(i => (
          <input
            key={i}
            value={labels[i] ?? ""}
            placeholder={i === 0 ? "e.g. Element" : i === 1 ? "e.g. Class" : `Label ${i + 1}`}
            onChange={e => setLabel(i, e.target.value)}
          />
        ))}
      </div>

      <div style={field}>
        <label>Description</label>
        <textarea value={card.description ?? ""} onChange={e => set({ description: e.target.value })} />
      </div>

      <div style={field}>
        <label>Flavour text</label>
        <textarea value={card.flavourText ?? ""} onChange={e => set({ flavourText: e.target.value })} />
      </div>

      <div style={field}>
        <label>Artist (bottom right)</label>
        <input value={card.artistName ?? ""} onChange={e => set({ artistName: e.target.value })} />
      </div>

      <div style={field}>
        <label>Creator (bottom left)</label>
        <input value={card.creatorName ?? ""} onChange={e => set({ creatorName: e.target.value })} />
      </div>

      <div style={field}>
        <label>Year</label>
        <input
          type="number"
          value={card.year ?? ""}
          onChange={e => set({ year: e.target.value ? Number(e.target.value) : undefined })}
        />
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