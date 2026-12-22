
import {
  useLayoutEffect,
  useRef,
  type CSSProperties,
  type ReactNode,
} from "react";

interface Props {
  children: ReactNode;
  deps: string;
  left: number;
  top: number;
  width: number;
  height: number;
  max: number;
  min: number;
  multiline?: boolean;
  style?: CSSProperties;
  className?: string;
}

export default function FitText({
  children,
  deps,
  left,
  top,
  width,
  height,
  max,
  min,
  multiline = false,
  style,
  className,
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
        (el.scrollHeight > el.clientHeight ||
          el.scrollWidth > el.clientWidth)
      ) {
        size -= 0.5;
        el.style.fontSize = `${size}px`;
      }
    };

    fit();
    document.fonts.ready.then(fit);
    document.fonts.addEventListener("loadingdone", fit);

    return () => {
      document.fonts.removeEventListener("loadingdone", fit);
    };
  }, [deps, max, min, width, height]);

  return (
    <div
      ref={ref}
      style={{
        position: "absolute",
        left,
        top,
        width,
        height,
        overflow: "hidden",
        lineHeight: multiline ? 1.208 : `${height}px`,
        whiteSpace: multiline ? "pre-wrap" : "nowrap",
        overflowWrap: multiline ? "break-word" : "normal",
        ...style,
      }}
    >
      <span
        className={className}
        style={{
          display: "inline-block",
          maxWidth: "100%",
          whiteSpace: "inherit",
          overflowWrap: "inherit",
          lineHeight: "inherit",
        }}
      >
        {children}
      </span>
    </div>
  );
}
