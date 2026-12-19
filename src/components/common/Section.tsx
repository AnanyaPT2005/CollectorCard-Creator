import type { ReactNode } from "react";

interface Props {
  title: string;
  defaultOpen?: boolean;
  children: ReactNode;
}

// Collapsible section
export default function Section({ title, defaultOpen = true, children }: Props) {
  return (
    <details className="section" open={defaultOpen}>
      <summary>{title}</summary>
      <div className="section__body">{children}</div>
    </details>
  );
}