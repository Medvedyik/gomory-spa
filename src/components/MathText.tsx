import { useMemo } from 'react';
import katex from 'katex';

const cache = new Map<string, string>();

/** Cached KaTeX render (inline math). */
export function renderTex(tex: string): string {
  let html = cache.get(tex);
  if (html === undefined) {
    html = katex.renderToString(tex, {
      throwOnError: false,
      displayMode: false,
      strict: 'ignore',
      output: 'html',
    });
    cache.set(tex, html);
  }
  return html;
}

/** Renders a pure LaTeX snippet inline. */
export function Tex({ tex, className }: { tex: string; className?: string }) {
  const html = useMemo(() => renderTex(tex), [tex]);
  return <span className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}

const MATH_SEGMENT = /\\\((.+?)\\\)/g;

interface Segment {
  math: boolean;
  body: string;
}

function splitMath(text: string): Segment[] {
  const out: Segment[] = [];
  let last = 0;
  MATH_SEGMENT.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = MATH_SEGMENT.exec(text)) !== null) {
    if (m.index > last) out.push({ math: false, body: text.slice(last, m.index) });
    out.push({ math: true, body: m[1] });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ math: false, body: text.slice(last) });
  return out;
}

/**
 * Renders mixed text with inline math fragments written as \( ... \).
 * Math parts are rendered via KaTeX, the rest stays as plain text.
 */
export function MathText({ text, className }: { text: string; className?: string }) {
  const parts = useMemo(() => splitMath(text), [text]);
  return (
    <span className={className}>
      {parts.map((p, i) =>
        p.math ? <Tex key={i} tex={p.body} /> : <span key={i}>{p.body}</span>,
      )}
    </span>
  );
}
