import type { ReactNode } from "react";
import { Copy } from "copy-ink";
import type { CopyReader } from "copy-ink/server";

import Reveal from "@/components/motion/Reveal";
import Quiet from "@/components/stage/Quiet";
import Paragraphs from "@/components/ui/Paragraphs";

export { Paragraphs };

/**
 * Shared shell for the imprint and privacy pages. Both are a heading plus a run
 * of titled blocks, so the layout lives here and each page supplies its blocks.
 */
export default function LegalPage({
  copy,
  scope,
  children,
}: {
  copy: CopyReader;
  scope: string;
  children: ReactNode;
}) {
  return (
    <div className="container-prose">
      <Quiet />
      <Reveal className="flex flex-col gap-5">
        <p className="note"><Copy field="hero.eyebrow" scope={scope} /></p>
        <h1><Copy field="hero.headline" scope={scope} /></h1>
        <p>
          <Copy field="hero.intro" scope={scope} />
        </p>
        {copy.has("hero.updated") ? (
          <p className="note">Last updated: <Copy field="hero.updated" scope={scope} /></p>
        ) : null}
      </Reveal>

      <div className="mt-14 flex flex-col gap-12">{children}</div>
    </div>
  );
}

export function LegalSection({
  heading,
  children,
}: {
  heading: string;
  children: ReactNode;
}) {
  return (
    <Reveal as="section" className="flex flex-col gap-4">
      <h2 className="text-(length:--text-h3)">{heading}</h2>
      <div className="prose-ink">{children}</div>
    </Reveal>
  );
}

/** A labelled run of lines, e.g. an address block. Empty lines are dropped. */
export function DetailList({ items }: { items: [string, string][] }) {
  const present = items.filter(([, value]) => value);
  if (!present.length) return null;

  return (
    <ul className="flex flex-col gap-1 not-prose">
      {present.map(([label, value]) => (
        <li key={label} className="flex flex-wrap gap-x-2">
          <span className="text-ink-faint">{label}:</span>
          <span className="text-ink-muted">{value}</span>
        </li>
      ))}
    </ul>
  );
}
