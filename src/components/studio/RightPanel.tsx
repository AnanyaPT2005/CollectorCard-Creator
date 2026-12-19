import type { Card, Collection } from "../../types/card";
import { TextFields } from "./EditorParts";

interface Props {
  card: Card;
  set: (patch: Partial<Card>) => void;
  collections: Collection[];
  collectionName: string;
  onCollectionNameChange: (name: string) => void;
  onSave: () => void;
  status: string;
}

export default function RightPanel({
  card, set, collections, collectionName, onCollectionNameChange, onSave, status,
}: Props) {
  return (
    <div className="panel">
      <div className="panel__title">Details</div>
      <TextFields
        card={card} set={set} collections={collections}
        collectionName={collectionName} onCollectionNameChange={onCollectionNameChange}
      />
      <button className="primary save" onClick={onSave}>Save card</button>
      <div className="status">{status}</div>
    </div>
  );
}