import React, { useMemo } from "react";
import { langOf } from "../lib/format";
import { Heading, renderMarkdown } from "../lib/markdown";

export const useProse = (source: string) => useMemo(() => renderMarkdown(source), [source]);

/** Markdown as article text. The renderer never lets raw HTML through. */
export function Prose({ html }: { html: string }) {
  return <div className="prose" lang={langOf(html)} dangerouslySetInnerHTML={{ __html: html }} />;
}

export function Contents({ headings, active }: { headings: Heading[]; active?: string }) {
  return (
    <ol className="space-y-1">
      {headings.map((heading) => (
        <li key={heading.id} className={heading.level === 3 ? "pl-4" : ""}>
          <a
            href={`#${encodeURIComponent(heading.id)}`}
            aria-current={active === heading.id ? "location" : undefined}
            className={`block py-1 leading-snug transition-colors hover:text-accent ${
              active === heading.id ? "font-semibold text-accent" : "text-muted"
            }`}
          >
            {heading.text}
          </a>
        </li>
      ))}
    </ol>
  );
}
