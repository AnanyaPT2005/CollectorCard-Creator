import { useState } from "react";
import CardPreview from "./components/studio/CardPreview";
import ElementEditor from "./components/studio/ElementEditor";
import { newCard, saveCard } from "./db/cardRepo";
import { db } from "./db/db";
import type { Card } from "./types/card";

export default function App() {
  const [card, setCard] = useState<Card>(newCard());
  const [status, setStatus] = useState("");

  async function handleSave() {
    try {
      await saveCard({ ...card });
      const saved = await db.cards.get(card.id); // reload (picks up updatedAt)
      if (saved) setCard(saved);
      setStatus("Saved ✓");
    } catch (err) {
      console.error(err);
      setStatus("Save failed");
    }
    setTimeout(() => setStatus(""), 2000);
  }

  return (
    <div style={{ display: "flex", gap: 32, padding: 24, alignItems: "flex-start" }}>
      <div>
        <ElementEditor card={card} onChange={setCard} />
        <button onClick={handleSave} style={{ width: 320, padding: 8 }}>
          Save card
        </button>
        <span style={{ marginLeft: 8 }}>{status}</span>
      </div>
      <CardPreview card={card} scale={0.6} />
    </div>
  );
}