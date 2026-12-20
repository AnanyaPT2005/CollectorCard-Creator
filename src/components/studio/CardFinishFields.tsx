
import type {
  Card,
  CardFinish,
  FinishStyle,
} from "../../types/card";

interface Props {
  card: Card;
  set: (patch: Partial<Card>) => void;
}

const DEFAULT_FINISH: CardFinish = {
  enabled: true,
  styles: ["holographic"],
  style: "holographic",
  targets: ["surface", "border", "text"],
  colorMode: "rainbow",
  intensity: 65,
  holoIntensity: 65,
  holoColor: "#a9dfff",
  metallicColor: "#c6d1df",
};

export default function CardFinishFields({ card, set }: Props) {
  const finish = { ...DEFAULT_FINISH, ...card.finish };

  const selectedStyles: FinishStyle[] =
    finish.styles ?? (finish.style ? [finish.style] : []);

  function update(patch: Partial<CardFinish>) {
    set({
      finish: {
        ...finish,
        ...patch,
        enabled: true,
      },
    });
  }

  function toggleStyle(style: FinishStyle, checked: boolean) {
    const styles = checked
      ? [...selectedStyles, style]
      : selectedStyles.filter(item => item !== style);

    update({
      styles,
      style: styles[0],
    });
  }

  return (
    <div>
      <div className="field">
        <label>Card effects</label>

        <label>
          <input
            type="checkbox"
            checked={selectedStyles.includes("holographic")}
            onChange={e =>
              toggleStyle("holographic", e.target.checked)
            }
          />
          Holographic surface
        </label>

        <label>
          <input
            type="checkbox"
            checked={selectedStyles.includes("metallic")}
            onChange={e =>
              toggleStyle("metallic", e.target.checked)
            }
          />
          Metallic border and text
        </label>
      </div>

      {selectedStyles.includes("holographic") && (
        <>
          <div className="field">
            <label>Holographic color</label>
            <input
              type="color"
              value={finish.holoColor ?? "#a9dfff"}
              onChange={e => update({ holoColor: e.target.value })}
            />
          </div>

          <div className="field">
            <label>
              Holographic intensity: {finish.holoIntensity ?? 65}%
            </label>
            <input
              type="range"
              min="0"
              max="100"
              value={finish.holoIntensity ?? 65}
              onChange={e =>
                update({ holoIntensity: Number(e.target.value) })
              }
            />
          </div>
        </>
      )}

      {selectedStyles.includes("metallic") && (
        <div className="field">
          <label>Metallic color</label>
          <input
            type="color"
            value={finish.metallicColor ?? "#c6d1df"}
            onChange={e =>
              update({ metallicColor: e.target.value })
            }
          />
        </div>
      )}
    </div>
  );
}
