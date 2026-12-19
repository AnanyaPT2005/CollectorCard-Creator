import type { Card } from "../../types/card";
import Section from "../common/Section";
import {
  RarityField, ColorFields, TextColorFields, ImageFields, LogoField, NumberField, LabelsFields, BackFields,
} from "./EditorParts";
import CardFinishFields from "./CardFinishFields";

interface Props {
  card: Card;
  set: (patch: Partial<Card>) => void;
  collectionName: string;
  onCollectionBackChange: (assetId: string) => void;
}

export default function LeftPanel({ card, set, collectionName, onCollectionBackChange }: Props) {
  return (
    <div className="panel">
      <div className="panel__title">Style</div>

      <Section title="Rarity & colors">
        <RarityField card={card} set={set} />
        <ColorFields card={card} set={set} />
        <TextColorFields card={card} set={set} />
      </Section>

      <Section title="Card image">
        <ImageFields card={card} set={set} />
      </Section>
      <Section title="Card finish (optional)" defaultOpen={false}>
  <CardFinishFields card={card} set={set} />
</Section>

      <Section title="Logo (optional)">
        <LogoField card={card} set={set} />
      </Section>

      <Section title="Card number">
        <NumberField card={card} set={set} />
      </Section>

      <Section title="Labels (optional, up to 4)">
        <LabelsFields card={card} set={set} />
      </Section>

      <Section title="Back design" defaultOpen={false}>
        <BackFields card={card} set={set} collectionName={collectionName} onCollectionBackChange={onCollectionBackChange} />
      </Section>
    </div>
  );
}