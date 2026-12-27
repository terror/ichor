import { javascriptLanguage } from '@codemirror/lang-javascript';
import { highlightCode, tagHighlighter, tags } from '@lezer/highlight';

export const highlighter = tagHighlighter([
  { tag: tags.comment, class: 'text-dim' },
  { tag: tags.keyword, class: 'text-glow' },
  { tag: [tags.string, tags.regexp], class: 'text-sand' },
  { tag: [tags.number, tags.bool, tags.null], class: 'text-sky' },
  {
    tag: [
      tags.function(tags.variableName),
      tags.function(tags.propertyName),
      tags.className,
    ],
    class: 'text-lilac',
  },
]);

export type Token = { text: string; style: string };

export function highlight(source: string): Token[] {
  const tokens: Token[] = [];

  highlightCode(
    source,
    javascriptLanguage.parser.parse(source),
    highlighter,
    (text, style) => tokens.push({ text, style }),
    () => tokens.push({ text: '\n', style: '' })
  );

  return tokens;
}
