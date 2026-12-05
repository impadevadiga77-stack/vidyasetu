import { useMemo } from 'react';
import katex from 'katex';

interface MathFormulaProps {
  latex: string;
  block?: boolean;
  className?: string;
}

export function MathFormula({ latex, block = false, className = '' }: MathFormulaProps) {
  const html = useMemo(() => {
    const cleaned = latex.replace(/^\$+|\$+$/g, '').trim();
    if (!cleaned) return '';
    try {
      return katex.renderToString(cleaned, {
        displayMode: block,
        throwOnError: false,
        strict: false,
        trust: false,
      });
    } catch {
      return '';
    }
  }, [latex, block]);

  if (!html) {
    return latex ? <code className="font-mono text-sm">{latex}</code> : null;
  }

  return (
    <span
      className={className}
      // KaTeX with trust: false generates sanitized math-only markup
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

interface RichMathTextProps {
  text: string;
  className?: string;
}

/**
 * Renders plain prose with optional inline $...$ LaTeX segments safely using KaTeX.
 */
export function RichMathText({ text, className = '' }: RichMathTextProps) {
  const segments = useMemo(() => {
    const parts: Array<{ type: 'text' | 'math'; value: string }> = [];
    const regex = /\$([^$]+)\$/g;
    let lastIndex = 0;
    let match: RegExpExecArray | null = null;
    while ((match = regex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        parts.push({ type: 'text', value: text.slice(lastIndex, match.index) });
      }
      parts.push({ type: 'math', value: match[1] });
      lastIndex = regex.lastIndex;
    }
    if (lastIndex < text.length) {
      parts.push({ type: 'text', value: text.slice(lastIndex) });
    }
    return parts;
  }, [text]);

  return (
    <span className={className}>
      {segments.map((seg, idx) =>
        seg.type === 'math' ? (
          <MathFormula key={idx} latex={seg.value} className="mx-0.5 inline-block align-middle" />
        ) : (
          <span key={idx}>{seg.value}</span>
        )
      )}
    </span>
  );
}
