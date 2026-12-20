
import type {
  Card,
  CardFinish,
  FinishStyle,
  FinishColorMode,
  MetallicTarget,
} from "../../types/card";

interface Props {
  card: Card;
  set: (patch: Partial<Card>) => void;
}

const DEFAULT_FINISH: CardFinish = {
  enabled: true,
  styles: ["holographic"],
  style: "holographic",
  targets: ["surface"],
  holoColorMode: "rainbow",
  metallicColorMode: "accent",
  holoColor: "#a9dfff",
  metallicColor: "#c6d1df",
  holoIntensity: 75,
  intensity: 75,
  metallicTargets: ["border", "text"],
};

export default function CardFinishFields({ card, set }: Props) {
  const finish = { ...DEFAULT_FINISH, ...card.finish };

  const selectedStyles =
  card.finish?.styles ??
  (card.finish?.style ? [card.finish.style] : ["holographic"]);

  const metallicTargets =
    finish.metallicTargets ?? ["border", "text"];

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
      : selectedStyles.filter(s => s !== style);

    update({ styles, style: styles[0] });
  }

  function toggleMetallicTarget(
    target: MetallicTarget,
    checked: boolean
  ) {
    const next = checked
      ? [...metallicTargets, target]
      : metallicTargets.filter(t => t !== target);

    update({ metallicTargets: next });
  }

  function colorModeField(
    label: string,
    value: FinishColorMode,
    onChange: (value: FinishColorMode) => void
  ) {
    return (
      <div className="field">
        <label>{label}</label>
        <select
          value={value}
          onChange={e =>
            onChange(e.target.value as FinishColorMode)
          }
        >
          <option value="rainbow">Rainbow</option>
          <option value="accent">Card accent</option>
          <option value="manual">Custom color</option>
        </select>
      </div>
    );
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
          Metallic finish
        </label>
      </div>

      {selectedStyles.includes("holographic") && (
        <>
          {colorModeField(
            "Holographic color",
            finish.holoColorMode ?? "rainbow",
            value => update({ holoColorMode: value })
          )}

          {(finish.holoColorMode ?? "rainbow") === "manual" && (
            <div className="field">
              <label>Holographic custom color</label>
              <input
                type="color"
                value={finish.holoColor ?? "#a9dfff"}
                onChange={e =>
                  update({ holoColor: e.target.value })
                }
              />
            </div>
          )}

          <div className="field">
            <label>
              Holographic intensity: {finish.holoIntensity ?? 75}%
            </label>
            <input
              type="range"
              min="0"
              max="100"
              value={finish.holoIntensity ?? 75}
              onChange={e =>
                update({
                  holoIntensity: Number(e.target.value),
                })
              }
            />
          </div>
        </>
      )}

      {selectedStyles.includes("metallic") && (
        <>
          {colorModeField(
            "Metallic color",
            finish.metallicColorMode ?? "accent",
            value => update({ metallicColorMode: value })
          )}

          {(finish.metallicColorMode ?? "accent") === "manual" && (
            <div className="field">
              <label>Metallic custom color</label>
              <input
                type="color"
                value={finish.metallicColor ?? "#c6d1df"}
                onChange={e =>
                  update({ metallicColor: e.target.value })
                }
              />
            </div>
          )}

          <div className="field">
            <label>Apply metallic shine to</label>

            {([
              ["border", "Card border"],
              ["text", "Name, subtitle, number and labels"],
              ["stars", "Rarity stars"],
              ["description", "Description and flavour text"],
              ["stats", "HP and ATK"],
            ] as [MetallicTarget, string][]).map(([target, label]) => (
              <label key={target}>
                <input
                  type="checkbox"
                  checked={metallicTargets.includes(target)}
                  onChange={e =>
                    toggleMetallicTarget(target, e.target.checked)
                  }
                />
                {label}
              </label>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
