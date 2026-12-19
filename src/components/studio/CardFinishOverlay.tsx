import type { CSSProperties } from "react";
import type { CardFinish } from "../../types/card";

interface Props {
  finish?: CardFinish;
  tiltX: number;
  tiltY: number;
}

export default function CardFinishOverlay({ finish, tiltX, tiltY }: Props) {
  if (!finish?.enabled) return null;

  const style = {
    "--finish-opacity": finish.intensity / 100,
    "--shine-x": `${50 + tiltY * 2}%`,
    "--shine-y": `${50 + tiltX * 2}%`,
    "--finish-color": finish.customColor ?? "#a9dfff",
  } as CSSProperties;

  return <div className={`card-finish-overlay ${finish.style}`} style={style} />;
}