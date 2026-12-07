import CardPreview from "./components/studio/CardPreview";
import type { Card } from "./types/card";

const sample: Card = {
  id: "1",
  name: "Sample Card",
  rarity: 5,
  number: 1,
  templateId: "default",
  description: "A short description goes here.",
  flavourText: "Flavour text goes here.",
  labels: { left: "Fire", right: "Hero" },
  artistName: "Artist",
  creatorName: "Your Name",
  year: 2026,
  createdAt: Date.now(),
  updatedAt: Date.now(),
};

export default function App() {
  return <CardPreview card={sample} scale={0.6} />;
}