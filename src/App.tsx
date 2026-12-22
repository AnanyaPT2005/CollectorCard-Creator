import { useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import CardPreview from "./components/studio/CardPreview";
import LeftPanel from "./components/studio/LeftPanel";
import RightPanel from "./components/studio/RightPanel";
import MobileStudio from "./components/studio/MobileStudio";
import MyCollection from "./pages/MyCollection";
import { useIsMobile } from "./hooks/useIsMobile";
import { newCard, saveCard } from "./db/cardRepo";
import { getOrCreateCollection } from "./db/collectionRepo";
import { downloadPng } from "./utils/exportPng";
import { db } from "./db/db";
import type { Card, Collection, Side } from "./types/card";
import { exportHtml } from "./utils/exportHtml";

const DRAFT_KEY = "draft";
interface Draft { card: Card; collectionName: string; pendingBack?: string }

export default function App() {
  const isMobile = useIsMobile();
  const [view, setView] = useState<"studio" | "gallery">("studio");
  const [card, setCard] = useState<Card>(newCard());
  const [collectionName, setCollectionName] = useState("");
  const [pendingBack, setPendingBack] = useState<string>();
  const [side, setSide] = useState<Side>("front");
  const [status, setStatus] = useState("");
  const [loaded, setLoaded] = useState(false);

  const collections = useLiveQuery(() => db.collections.toArray(), []) ?? [];
  const set = (patch: Partial<Card>) => setCard(c => ({ ...c, ...patch }));

  // Restore the unsaved draft after a reload
  useEffect(() => {
    navigator.storage?.persist?.();
    db.settings.get(DRAFT_KEY)
      .then(s => {
        const d = s?.value as Draft | undefined;
        if (d?.card) {
          setCard(d.card);
          setCollectionName(d.collectionName ?? "");
          setPendingBack(d.pendingBack);
        }
      })
      .catch(console.error)
      .finally(() => setLoaded(true));
  }, []);

  // Autosave the draft
  useEffect(() => {
    if (!loaded) return;
    const t = setTimeout(() => {
      db.settings
        .put({ key: DRAFT_KEY, value: { card, collectionName, pendingBack } satisfies Draft })
        .catch(console.error);
    }, 400);
    return () => clearTimeout(t);
  }, [card, collectionName, pendingBack, loaded]);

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

  const download = () => downloadPng(card, previewCollection, side);
const downloadHtml = () => exportHtml(card, previewCollection);
  if (!loaded) return null;

  if (isMobile && view === "studio") {
    return (
      <MobileStudio
        card={card}
        set={set}
        collections={collections}
        previewCollection={previewCollection}
        collectionName={collectionName}
        onCollectionNameChange={changeCollectionName}
        onCollectionBackChange={setPendingBack}
        side={side}
        onSide={setSide}
        onSave={handleSave}
        status={status}
        onDownload={download}
        onExportHtml={downloadHtml}
        onNew={handleNew}
        onGallery={() => setView("gallery")}
      />
    );
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="row">
          <h1>CollectCard Creator</h1>
          <button onClick={handleNew}>+ New card</button>
        </div>
        <button onClick={() => setView(view === "gallery" ? "studio" : "gallery")}>
          {view === "gallery" ? "Back to studio" : "My collection"}
        </button>
      </header>

      {view === "gallery" ? (
        <MyCollection onEdit={handleEdit} />
      ) : (
        <div className="studio">
          <LeftPanel
            card={card}
            set={set}
            collectionName={collectionName}
            onCollectionBackChange={setPendingBack}
          />

          <div className="stage">
            <div className="row stage__bar">
              <div className="seg">
                <button className={side === "front" ? "active" : ""} onClick={() => setSide("front")}>Front</button>
                <button className={side === "back" ? "active" : ""} onClick={() => setSide("back")}>Back</button>
              </div>
              <button onClick={download}>Download {side} PNG</button>
              <button onClick={downloadHtml}>Export interactive HTML</button>
            </div>
            <CardPreview
              card={card}
              collection={previewCollection}
              side={side}
              flippable
              scale={0.7}
              onArtChange={set}
            />
          </div>

          <RightPanel
            card={card}
            set={set}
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