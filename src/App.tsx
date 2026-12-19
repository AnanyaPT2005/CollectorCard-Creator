import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import CardPreview from "./components/studio/CardPreview";
import LeftPanel from "./components/studio/LeftPanel";
import RightPanel from "./components/studio/RightPanel";
import MyCollection from "./pages/MyCollection";
import { newCard, saveCard } from "./db/cardRepo";
import { getOrCreateCollection } from "./db/collectionRepo";
import { downloadPng } from "./utils/exportPng";
import { db } from "./db/db";
import type { Card, Collection, Side } from "./types/card";

export default function App() {
  const [view, setView] = useState<"studio" | "gallery">("studio");
  const [card, setCard] = useState<Card>(newCard());
  const [collectionName, setCollectionName] = useState("");
  const [pendingBack, setPendingBack] = useState<string>();
  const [side, setSide] = useState<Side>("front");
  const [status, setStatus] = useState("");

  const collections = useLiveQuery(() => db.collections.toArray(), []) ?? [];

  const typed = collectionName.trim();
  const existing = collections.find(c => c.name.toLowerCase() === typed.toLowerCase());
  const previewCollection: Collection | undefined = typed
    ? {
        ...(existing ?? { id: "", name: typed, createdAt: 0 }),
        backAssetId: pendingBack ?? existing?.backAssetId,
      }
    : undefined;

  function changeCollectionName(name: string) {
    setCollectionName(name);
    setPendingBack(undefined);
  }

  async function handleSave() {
    try {
      const col = await getOrCreateCollection(collectionName);
      if (col && pendingBack) {
        await db.collections.update(col.id, { backAssetId: pendingBack });
        setPendingBack(undefined);
      }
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
    setPendingBack(undefined);
    setSide("front");
    setView("studio");
  }

  function handleNew() {
    setCard(newCard());
    setCollectionName("");
    setPendingBack(undefined);
    setSide("front");
    setView("studio");
  }

  return (
    <div style={{ padding: 24 }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <button onClick={handleNew}>New card</button>
        <button onClick={() => setView(view === "gallery" ? "studio" : "gallery")}>
          {view === "gallery" ? "Back to studio" : "My collection"}
        </button>
      </header>

      {view === "gallery" ? (
        <MyCollection onEdit={handleEdit} />
      ) : (
        <div style={{ display: "flex", gap: 32, justifyContent: "center", alignItems: "flex-start" }}>
          <LeftPanel
            card={card}
            onChange={setCard}
            collectionName={collectionName}
            onCollectionBackChange={setPendingBack}
          />

          <div style={{ position: "sticky", top: 16 }}>
            <div style={{ display: "flex", gap: 8, marginBottom: 8, justifyContent: "center" }}>
              <button onClick={() => setSide("front")} style={{ fontWeight: side === "front" ? "bold" : "normal" }}>Front</button>
              <button onClick={() => setSide("back")} style={{ fontWeight: side === "back" ? "bold" : "normal" }}>Back</button>
              <button onClick={() => downloadPng(card, previewCollection, side)}>
                Download {side} PNG
              </button>
            </div>
            <CardPreview
              card={card}
              collection={previewCollection}
              side={side}
              flippable
              scale={0.7}
              onArtChange={patch => setCard(c => ({ ...c, ...patch }))}
            />
          </div>

          <RightPanel
            card={card}
            onChange={setCard}
            collections={collections}
            collectionName={collectionName}
            onCollectionNameChange={changeCollectionName}
            onSave={handleSave}
            status={status}
          />
        </div>
      )}
    </div>
  );
}