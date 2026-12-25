import { useMemo } from 'react';
import katex from 'katex';

interface MathTextProps {
  text: string;
  className?: string;
}

interface Segment {
  kind: 'text' | 'inline' | 'block' | 'code';
  content: string;
}

function renderKatex(tex: string, displayMode: boolean): string {
  try {
    return katex.renderToString(tex, {
      displayMode,
      throwOnError: false,
      strict: false,
    });
  } catch {
    return tex;
  }
}

function parseInlineMathAndCode(input: string): Segment[] {
  const result: Segment[] = [];
  const regex = /(\$\$[\s\S]*?\$\$|\$(?!\s)[^$\n]+?(?<!\s)\$|`[^`\n]+`)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(input)) !== null) {
    if (match.index > lastIndex) {
      result.push({ kind: 'text', content: input.slice(lastIndex, match.index) });
    }
    const token = match[0];
    if (token.startsWith('$$') && token.endsWith('$$')) {
      result.push({ kind: 'block', content: token.slice(2, -2).trim() });
    } else if (token.startsWith('$') && token.endsWith('$')) {
      result.push({ kind: 'inline', content: token.slice(1, -1).trim() });
    } else if (token.startsWith('`') && token.endsWith('`')) {
      result.push({ kind: 'code', content: token.slice(1, -1) });
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < input.length) {
    result.push({ kind: 'text', content: input.slice(lastIndex) });
  }
  return result;
}

function renderRichInline(input: string, keyPrefix: string) {
  // Parse **bold** FIRST so bold wrappers around $math$ or `code` work cleanly!
  const nodes: React.ReactNode[] = [];
  const boldRegex = /(\*\*[^*]+\*\*)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let idx = 0;

  const renderInner = (chunk: string, pfx: string) => {
    // Also handle single *italic* carefully (not touching math inside $$ / $)
    const segs = parseInlineMathAndCode(chunk);
    return segs.map((seg, i) => {
      if (seg.kind === 'block') {
        return (
          <span
            key={`${pfx}-b-${i}`}
            className="block my-2 overflow-x-auto"
            dangerouslySetInnerHTML={{ __html: renderKatex(seg.content, true) }}
          />
        );
      }
      if (seg.kind === 'inline') {
        return (
          <span
            key={`${pfx}-m-${i}`}
            className="mx-0.5 align-baseline"
            dangerouslySetInnerHTML={{ __html: renderKatex(seg.content, false) }}
          />
        );
      }
      if (seg.kind === 'code') {
        return (
          <code
            key={`${pfx}-c-${i}`}
            className="mx-0.5 px-1.5 py-0.5 rounded bg-[var(--bg-soft)] border border-[var(--border)] font-mono text-[0.88em]"
          >
            {seg.content}
          </code>
        );
      }
      // Subtle italic support on pure text segments only
      const itParts = seg.content.split(/(\*[^*\n]+\*)/g);
      return (
        <span key={`${pfx}-t-${i}`}>
          {itParts.map((part, j) => {
            if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
              return (
                <em key={j} className="italic opacity-85">
                  {part.slice(1, -1)}
                </em>
              );
            }
            return part;
          })}
        </span>
      );
    });
  };

  while ((m = boldRegex.exec(input)) !== null) {
    if (m.index > last) {
      nodes.push(<span key={`${keyPrefix}-pre-${idx}`}>{renderInner(input.slice(last, m.index), `${keyPrefix}-p${idx}`)}</span>);
    }
    const inner = m[0].slice(2, -2);
    nodes.push(
      <strong key={`${keyPrefix}-strong-${idx}`} className="font-semibold text-[var(--ink)]">
        {renderInner(inner, `${keyPrefix}-s${idx}`)}
      </strong>,
    );
    last = boldRegex.lastIndex;
    idx += 1;
  }

  if (last < input.length) {
    nodes.push(<span key={`${keyPrefix}-tail`}>{renderInner(input.slice(last), `${keyPrefix}-tail`)}</span>);
  }

  return nodes;
}

export function MathBlock({ latex, className = '' }: { latex: string; className?: string }) {
  const html = useMemo(() => renderKatex(latex, true), [latex]);
  return <div className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}

export function MathText({ text, className = '' }: MathTextProps) {
  const blocks = useMemo(() => {
    // Keep multi-line $$...$$ blocks intact before splitting normal lines
    const tokens: { kind: 'display' | 'hr' | 'quote' | 'line'; content: string }[] = [];
    const parts = text.split(/(\$\$[\s\S]*?\$\$)/g);
    parts.forEach((part) => {
      if (part.startsWith('$$') && part.endsWith('$$')) {
        tokens.push({ kind: 'display', content: part.slice(2, -2).trim() });
      } else {
        part.split('\n').forEach((line) => {
          const trimmed = line.trim();
          if (trimmed === '---' || trimmed === '***') {
            tokens.push({ kind: 'hr', content: '' });
          } else if (trimmed.startsWith('> ')) {
            tokens.push({ kind: 'quote', content: trimmed.slice(2) });
          } else {
            tokens.push({ kind: 'line', content: line });
          }
        });
      }
    });
    return tokens;
  }, [text]);

  return (
    <span className={`block space-y-1 ${className}`}>
      {blocks.map((blk, i) => {
        if (blk.kind === 'display') {
          return (
            <span
              key={i}
              className="block my-2 overflow-x-auto"
              dangerouslySetInnerHTML={{ __html: renderKatex(blk.content, true) }}
            />
          );
        }
        if (blk.kind === 'hr') {
          return <span key={i} className="block my-2.5 border-t border-[var(--border)]" />;
        }
        if (blk.kind === 'quote') {
          return (
            <span
              key={i}
              className="block my-1.5 pl-3 border-l-2 border-[var(--pine)]/60 text-[var(--ink-muted)]"
            >
              {renderRichInline(blk.content, `q-${i}`)}
            </span>
          );
        }
        if (!blk.content.trim()) {
          return <span key={i} className="block h-1.5" />;
        }
        return (
          <span key={i} className="block">
            {renderRichInline(blk.content, `l-${i}`)}
          </span>
        );
      })}
    </span>
  );
}
