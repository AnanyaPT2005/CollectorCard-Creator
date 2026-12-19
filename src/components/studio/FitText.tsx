import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from "react";

interface Props {
  children: ReactNode;
  deps: string;        // changes whenever the content changes, triggers a refit
  left: number;
  top: number;
  width: number;
  height: number;
  max: number;         // starting font size
  min: number;         // smallest allowed font size
  multiline?: boolean; // wrap text (description); otherwise one line
  style?: CSSProperties;
}

// Draws text in a fixed box and shrinks the font until it fits (down to `min`).
export default function FitText({
  children, deps, left, top, width, height, max, min, multiline = false, style,
}: Props) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;

    const fit = () => {
      let size = max;
      el.style.fontSize = `${size}px`;
      while (
        size > min &&
        (el.scrollHeight > el.clientHeight || el.scrollWidth > el.clientWidth)
      ) {
        size -= 0.5;
        el.style.fontSize = `${size}px`;
      }
    };

    fit();
    document.fonts.ready.then(fit);                       // refit once fonts load
    document.fonts.addEventListener("loadingdone", fit);
    return () => document.fonts.removeEventListener("loadingdone", fit);
  }, [deps, max, min, width, height]);

  return (
    <div
      ref={ref}
      style={{
        position: "absolute",
        left, top, width, height,
        overflow: "hidden",
        lineHeight: multiline ? 1.208 : `${height}px`,
        whiteSpace: multiline ? "pre-wrap" : "nowrap",
        overflowWrap: multiline ? "break-word" : "normal",
        ...style,
      }}
    >
      {children}
    </div>
  );
}