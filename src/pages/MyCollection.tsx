import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../db/db";
import { duplicateCard, deleteCard } from "../db/cardRepo";
import CardPreview from "../components/studio/CardPreview";
import type { Card } from "../types/card";

export default function MyCollection({ onEdit }: { onEdit: (card: Card) => void }) {
  const [filter, setFilter] = useState("all"); // "all" | "none" | collectionId
  const cards = useLiveQuery(() => db.cards.toArray(), []);
  const collections = useLiveQuery(() => db.collections.toArray(), []);

  if (!cards || !collections) return <p>Loading…</p>;

  const shown = cards
    .filter(c =>
      filter === "all" ? true : filter === "none" ? !c.collectionId : c.collectionId === filter
    )
    .sort((a, b) => b.updatedAt - a.updatedAt);

  return (
    <div>
      <label>Filter by collection: </label>
      <select value={filter} onChange={e => setFilter(e.target.value)}>
        <option value="all">All cards</option>
        <option value="none">No collection</option>
        {collections.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
      </select>
      <span style={{ marginLeft: 12 }}>{shown.length} card(s)</span>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 24, marginTop: 16 }}>
        {shown.map(card => (
          <div key={card.id}>
            <CardPreview
              card={card}
              collection={collections.find(c => c.id === card.collectionId)}
              scale={0.3}
            />
            <div style={{ display: "flex", gap: 6, marginTop: 6 }}>
              <button onClick={() => onEdit(card)}>Edit</button>
              <button onClick={() => duplicateCard(card.id)}>Duplicate</button>
              <button
                onClick={() => confirm(`Delete "${card.name}"?`) && deleteCard(card.id)}
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}