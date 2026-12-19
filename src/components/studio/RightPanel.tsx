import type { Card, Collection } from "../../types/card";

interface Props {
  card: Card;
  onChange: (card: Card) => void;
  collections: Collection[];
  collectionName: string;
  onCollectionNameChange: (name: string) => void;
  onSave: () => void;
  status: string;
}

const field: React.CSSProperties = { display: "flex", flexDirection: "column", gap: 4, marginBottom: 16 };

export default function RightPanel({
  card, onChange, collections, collectionName, onCollectionNameChange, onSave, status,
}: Props) {
  const set = (patch: Partial<Card>) => onChange({ ...card, ...patch });

  return (
    <div style={{ width: 300, flexShrink: 0 }}>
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
        <label>Description</label>
        <textarea rows={5} value={card.description ?? ""} onChange={e => set({ description: e.target.value })} />
      </div>

      <div style={field}>
        <label>Flavour text</label>
        <textarea rows={4} value={card.flavourText ?? ""} onChange={e => set({ flavourText: e.target.value })} />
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
        <label>Date (year)</label>
        <input
          type="number"
          value={card.year ?? ""}
          onChange={e => set({ year: e.target.value ? Number(e.target.value) : undefined })}
        />
      </div>

      <button onClick={onSave} style={{ width: "100%", padding: 10, fontWeight: "bold" }}>
        Save card
      </button>
      <div style={{ marginTop: 6, minHeight: 20 }}>{status}</div>
    </div>
  );
}