import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../db/db";
import { duplicateCard, deleteCard } from "../db/cardRepo";
import { exportPdf, exportZip } from "../utils/exportPng";
import { useIsMobile } from "../hooks/useIsMobile";
import CardPreview from "../components/studio/CardPreview";
import type { Card, Collection } from "../types/card";

type ExportFn = (
  cards: Card[], collections: Collection[], onProgress?: (d: number, t: number) => void
) => Promise<void>;

export default function MyCollection({ onEdit }: { onEdit: (card: Card) => void }) {
  // all hooks must stay inside this function, before any early return
  const isMobile = useIsMobile();
  const [filter, setFilter] = useState("all");
  const [progress, setProgress] = useState("");
  const cards = useLiveQuery(() => db.cards.toArray(), []);
  const collections = useLiveQuery(() => db.collections.toArray(), []);

  if (!cards || !collections) return <p>Loading…</p>;

  const shown = cards
    .filter(c =>
      filter === "all" ? true : filter === "none" ? !c.collectionId : c.collectionId === filter
    )
    .sort((a, b) => b.updatedAt - a.updatedAt);

  // export in card-number order
  const ordered = [...shown].sort((a, b) => (a.number ?? 0) - (b.number ?? 0));

  async function run(fn: ExportFn) {
    if (!ordered.length) return;
    try {
      await fn(ordered, collections!, (d, t) => setProgress(`Exporting ${d}/${t}…`));
    } catch (err) {
      console.error(err);
      alert("Export failed. See the console.");
    }
    setProgress("");
  }

  return (
    <div>
      <div className="row" style={{ marginBottom: 12, flexWrap: "wrap" }}>
        <label>Filter by collection:</label>
        <select style={{ width: 220 }} value={filter} onChange={e => setFilter(e.target.value)}>
          <option value="all">All cards</option>
          <option value="none">No collection</option>
          {collections.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <span>{shown.length} card(s)</span>
      </div>

      <div className="row" style={{ flexWrap: "wrap" }}>
        <button disabled={!!progress} onClick={() => run((c, cols, p) => exportPdf(c, cols, p, "pairs"))}>
          PDF: front + back pairs (8 faces/page)
        </button>
        <button disabled={!!progress} onClick={() => run((c, cols, p) => exportPdf(c, cols, p, "max"))}>
          PDF: max faces (9/page)
        </button>
        <button disabled={!!progress} onClick={() => run(exportZip)}>PNG (ZIP)</button>
        <span>{progress}</span>
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 24, marginTop: 16 }}>
        {shown.map(card => (
          <div key={card.id}>
            <CardPreview
              card={card}
              collection={collections.find(c => c.id === card.collectionId)}
              scale={isMobile ? 0.2 : 0.3}
            />
            <div className="row" style={{ marginTop: 6 }}>
              <button className="small" onClick={() => onEdit(card)}>Edit</button>
              <button className="small" onClick={() => duplicateCard(card.id)}>Duplicate</button>
              <button className="small" onClick={() => confirm(`Delete "${card.name}"?`) && deleteCard(card.id)}>
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}