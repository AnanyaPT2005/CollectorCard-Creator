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

export default function RightPanel({
  card, onChange, collections, collectionName, onCollectionNameChange, onSave, status,
}: Props) {
  const set = (patch: Partial<Card>) => onChange({ ...card, ...patch });

  return (
    <div className="panel">
      <div className="panel__title">Details</div>

      <div className="field">
        <label>Name</label>
        <input value={card.name} onChange={e => set({ name: e.target.value })} />
      </div>

      <div className="field">
        <label>Subtitle (optional)</label>
        <input value={card.subtitle ?? ""} onChange={e => set({ subtitle: e.target.value })} />
      </div>

      <div className="field">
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

      <div className="field">
        <label>Description</label>
        <textarea rows={5} value={card.description ?? ""} onChange={e => set({ description: e.target.value })} />
      </div>

      <div className="field">
        <label>Flavour text</label>
        <textarea rows={4} value={card.flavourText ?? ""} onChange={e => set({ flavourText: e.target.value })} />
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
          type="number"
          value={card.year ?? ""}
          onChange={e => set({ year: e.target.value ? Number(e.target.value) : undefined })}
        />
      </div>

      <button className="primary save" onClick={onSave}>Save card</button>
      <div className="status">{status}</div>
    </div>
  );
}