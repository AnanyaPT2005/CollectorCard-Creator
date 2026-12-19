
import type {
  Card,
  CardFinish,
  FinishStyle,
  FinishColorMode,
} from "../../types/card";

interface Props {
  card: Card;
  set: (patch: Partial<Card>) => void;
}

const DEFAULT_FINISH: CardFinish = {
  enabled: true,
  style: "holographic",
  targets: ["surface"],
  colorMode: "rainbow",
  intensity: 25,
  customColor: "#a9dfff",
};

export default function CardFinishFields({ card, set }: Props) {
  const finish = { ...DEFAULT_FINISH, ...card.finish };

  function update(patch: Partial<CardFinish>) {
    set({
      finish: {
        ...finish,
        ...patch,
        enabled: true,
      },
    });
  }

  function changeStyle(style: FinishStyle) {
    update({
      style,
      targets: style === "metallic" ? ["border", "text"] : ["surface"],
    });
  }

  return (
    <div>
      <div className="field">
        <label>Finish style</label>
        <select
          value={finish.style}
          onChange={e => changeStyle(e.target.value as FinishStyle)}
        >
          <option value="holographic">Holographic</option>
          <option value="metallic">Metallic</option>
        </select>
      </div>

      <div className="field">
        <label>Color mode</label>
        <select
          value={finish.colorMode}
          onChange={e =>
            update({ colorMode: e.target.value as FinishColorMode })
          }
        >
          <option value="rainbow">Rainbow</option>
          <option value="dominant">Dominant color</option>
          <option value="manual">Custom color</option>
        </select>
      </div>

      {finish.colorMode === "manual" && (
        <div className="field">
          <label>Custom color</label>
          <input
            type="color"
            value={finish.customColor ?? "#a9dfff"}
            onChange={e => update({ customColor: e.target.value })}
          />
        </div>
      )}

      <div className="field">
        <label>Finish intensity: {finish.intensity}%</label>
        <input
          type="range"
          min="0"
          max="100"
          value={finish.intensity}
          onChange={e =>
            update({ intensity: Number(e.target.value) })
          }
        />
      </div>
    </div>
  );
}
