import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import CardPreview from "./components/studio/CardPreview";
import ElementEditor from "./components/studio/ElementEditor";
import MyCollection from "./pages/MyCollection";
import { newCard, saveCard } from "./db/cardRepo";
import { getOrCreateCollection } from "./db/collectionRepo";
import { db } from "./db/db";
import type { Card, Collection } from "./types/card";

export default function App() {
  const [view, setView] = useState<"studio" | "gallery">("studio");
  const [card, setCard] = useState<Card>(newCard());
  const [collectionName, setCollectionName] = useState("");
  const [status, setStatus] = useState("");

  const collections = useLiveQuery(() => db.collections.toArray(), []) ?? [];

  // Preview collection: existing one, or a temporary one for a newly typed name
  const typed = collectionName.trim();
  const previewCollection: Collection | undefined =
    collections.find(c => c.name.toLowerCase() === typed.toLowerCase()) ??
    (typed ? { id: "", name: typed, createdAt: 0 } : undefined);

  async function handleSave() {
    try {
      const col = await getOrCreateCollection(collectionName);
      await saveCard({ ...card, collectionId: col?.id });
      const saved = await db.cards.get(card.id);
      if (saved) setCard(saved);
      setStatus("Saved ✓");
    } catch (err) {
      console.error(err);
      setStatus("Save failed");
    }
    setTimeout(() => setStatus(""), 2000);
  }

  function handleEdit(c: Card) {
    setCard(c);
    setCollectionName(collections.find(col => col.id === c.collectionId)?.name ?? "");
    setView("studio");
  }

  function handleNew() {
    setCard(newCard());
    setCollectionName("");
    setView("studio");
  }

  return (
    <div style={{ padding: 24 }}>
      <nav style={{ display: "flex", gap: 8, marginBottom: 16 }}>
        <button onClick={handleNew}>New card</button>
        <button onClick={() => setView("gallery")}>My collection</button>
      </nav>

      {view === "gallery" ? (
        <MyCollection onEdit={handleEdit} />
      ) : (
        <div style={{ display: "flex", gap: 32, alignItems: "flex-start" }}>
          <div>
            <ElementEditor
              card={card}
              onChange={setCard}
              collections={collections}
              collectionName={collectionName}
              onCollectionNameChange={setCollectionName}
            />
            <button onClick={handleSave} style={{ width: 320, padding: 8 }}>
              Save card
            </button>
            <span style={{ marginLeft: 8 }}>{status}</span>
          </div>
          <CardPreview card={card} collection={previewCollection} scale={0.6} />
        </div>
      )}
    </div>
  );
}