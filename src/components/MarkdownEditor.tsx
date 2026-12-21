import { markdown, markdownLanguage } from '@codemirror/lang-markdown';
import { HighlightStyle, syntaxHighlighting, syntaxTree } from '@codemirror/language';
import { type SyntaxNode } from '@lezer/common';
import { tags } from '@lezer/highlight';
import { EditorView, hoverTooltip } from '@codemirror/view';
import CodeMirror from '@uiw/react-codemirror';
import type { FocusEventHandler } from 'react';
import { cn } from 'cn';

const markdownHighlight = HighlightStyle.define([
  { class: 'cm-md-markup', tag: tags.processingInstruction },
  { tag: tags.heading, fontWeight: '600' },
  { tag: tags.strong, fontWeight: '600' },
  { tag: tags.emphasis, fontStyle: 'italic' },
  { tag: tags.strikethrough, textDecoration: 'line-through' },
  { class: 'cm-md-link', tag: [tags.link, tags.url] },
  { tag: [tags.monospace, tags.meta], fontFamily: 'var(--font-mono)', fontSize: '0.9em' },
  { tag: tags.quote, color: 'var(--muted-foreground)' },
]);

function openableUrl(raw: string) {
  try {
    const url = new URL(raw, window.location.href);
    if (url.protocol === 'http:' || url.protocol === 'https:' || url.protocol === 'mailto:') {
      return url.href;
    }
  } catch {
    return null;
  }
  return null;
}

function linkAt(view: EditorView, pos: number, side: -1 | 1) {
  const { state } = view;
  let node: SyntaxNode | null = syntaxTree(view.state).resolveInner(pos, side);

  for (; node; node = node.parent) {
    if (node.name === 'URL') {
      const target = node.parent;
      const raw = state.sliceDoc(node.from, node.to);
      return { from: target?.from ?? node.from, to: target?.to ?? node.to, raw };
    }
    if (['Link', 'Image', 'Autolink', 'LinkReference'].includes(node.name)) {
      const target = node.getChild('URL');
      if (target) {
        return { from: node.from, to: node.to, raw: state.sliceDoc(target.from, target.to) };
      }
    }
  }
  return null;
}

const linkTooltips = hoverTooltip((view, pos, side) => {
  const link = linkAt(view, pos, side);
  if (!link) return null;
  const href = openableUrl(link.raw);
  if (!href) return null;

  return {
    above: true,
    create() {
      const anchor = document.createElement('a');
      anchor.href = href;
      anchor.target = '_blank';
      anchor.rel = 'noopener noreferrer';
      anchor.textContent = 'Open in new tab';
      anchor.className =
        'inline-flex items-center rounded-md bg-foreground px-3 py-1.5 text-xs text-background no-underline shadow-none';
      return { dom: anchor };
    },
    end: link.to,
    pos: link.from,
  };
});

const editorTheme = EditorView.theme({
  '&': { backgroundColor: 'transparent', color: 'var(--foreground)', minHeight: '4rem' },
  '&.cm-focused': { outline: 'none' },
  '.cm-content': { caretColor: 'var(--foreground)', padding: '0' },
  '.cm-cursor, .cm-dropCursor': { borderLeftColor: 'var(--foreground)' },
  '.cm-line': { padding: '0' },
  '.cm-md-markup': { opacity: '0.4', transition: 'opacity 150ms ease' },
  '&.cm-focused .cm-md-markup': { opacity: '1' },
  '.cm-md-link': {
    color: 'var(--link)',
    textDecoration: 'underline',
    textUnderlineOffset: '2px',
  },
  '.cm-placeholder': { color: 'var(--muted-foreground)' },
  '.cm-scroller': {
    alignItems: 'stretch !important',
    flex: '1 1 auto',
    fontFamily: 'inherit',
    height: 'auto !important',
    lineHeight: 'inherit',
    overflow: 'visible',
  },
  '.cm-selectionBackground, &.cm-focused .cm-selectionBackground': {
    backgroundColor: 'color-mix(in oklch, var(--foreground) 16%, transparent)',
  },
  '.cm-tooltip': { backgroundColor: 'transparent', border: '0' },
  '.cm-tooltip-section': { border: '0' },
});

const extensions = [
  markdown({ base: markdownLanguage }),
  syntaxHighlighting(markdownHighlight),
  editorTheme,
  linkTooltips,
  EditorView.lineWrapping,
  EditorView.contentAttributes.of({ 'aria-label': 'Note' }),
];

const basicSetup = {
  autocompletion: false,
  bracketMatching: false,
  closeBrackets: false,
  foldGutter: false,
  highlightActiveLine: false,
  highlightActiveLineGutter: false,
  highlightSelectionMatches: false,
  lineNumbers: false,
  lintKeymap: false,
};

type MarkdownEditorProps = {
  autoFocus?: boolean;
  className?: string;
  onBlur?: FocusEventHandler<HTMLDivElement>;
  onChange: (value: string) => void;
  placeholder?: string;
  value: string;
};

export function MarkdownEditor({
  autoFocus,
  className,
  onBlur,
  onChange,
  placeholder,
  value,
}: MarkdownEditorProps) {
  return (
    <CodeMirror
      autoFocus={autoFocus}
      basicSetup={basicSetup}
      className={cn('flex min-h-16 flex-col text-base/7 [&_.cm-editor]:flex-1 md:text-lg/8', className)}
      extensions={extensions}
      indentWithTab={false}
      onBlur={onBlur}
      onChange={onChange}
      placeholder={placeholder}
      theme="none"
      value={value}
    />
  );
}
