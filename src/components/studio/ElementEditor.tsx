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

export default function ElementEditor({
  card, onChange, collections, collectionName, onCollectionNameChange, onCollectionBackChange,
}: Props) {
  const set = (patch: Partial<Card>) => onChange({ ...card, ...patch });

  async function storeImage(file: File) {
    const id = crypto.randomUUID();
    await db.assets.add({ id, name: file.name, blob: file, mimeType: file.type, createdAt: Date.now() });
    return id;
  }

  async function handleImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) set({ artAssetId: await storeImage(file) });
  }

  async function handleBack(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) set({ backAssetId: await storeImage(file) });
  }

  async function handleCollectionBack(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) onCollectionBackChange(await storeImage(file));
  }

  return (
    <div style={{ width: 320 }}>
      <div style={field}>
        <label>Rarity</label>
        <div style={{ display: "flex", gap: 8 }}>
          {([3, 4, 5] as Rarity[]).map(r => (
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
        <label>Name</label>
        <input value={card.name} onChange={e => set({ name: e.target.value })} />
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
        <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleImage} />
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

      <div style={field}>
        <label>Card No.</label>
        <input
          type="number"
          value={card.number ?? ""}
          onChange={e => set({ number: e.target.value ? Number(e.target.value) : undefined })}
        />
      </div>

      <div style={field}>
        <label>Label (left)</label>
        <input
          value={card.labels?.left ?? ""}
          onChange={e => set({ labels: { ...card.labels, left: e.target.value } })}
        />
      </div>

      <div style={field}>
        <label>Label (right)</label>
        <input
          value={card.labels?.right ?? ""}
          onChange={e => set({ labels: { ...card.labels, right: e.target.value } })}
        />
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
        <label>Artist</label>
        <input value={card.artistName ?? ""} onChange={e => set({ artistName: e.target.value })} />
      </div>

      <div style={field}>
        <label>Creator (watermark)</label>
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
    </div>
  );
}