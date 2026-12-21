const excerptLength = 160;

const inlineMarkdown = [
  [/!?\[([^\]]*)\]\([^)]*\)/g, '$1'],
  [/!?\[([^\]]*)\]\[[^\]]*\]/g, '$1'],
  [/<((?:https?:\/\/|mailto:)[^>]+)>/g, '$1'],
  [/`+([^`]*)`+/g, '$1'],
  [/(?<!\w)(\*\*\*|___)(?=\S)(.+?)(?<=\S)\1(?!\w)/g, '$2'],
  [/(?<!\w)(\*\*|__)(?=\S)(.+?)(?<=\S)\1(?!\w)/g, '$2'],
  [/(?<!\w)([*_])(?=\S)(.+?)(?<=\S)\1(?!\w)/g, '$2'],
  [/~~(?=\S)(.+?)(?<=\S)~~/g, '$1'],
  [/\\([\\`*_{}[\]()#+\-.!>~|])/g, '$1'],
] as const;

const blockMarkdown = [
  /^\s{0,3}#{1,6}(?:\s+|$)/,
  /^(?:\s{0,3}>\s?)+/,
  /^\s{0,3}(?:[-+*]|\d+[.)])\s+(?:\[[ xX]\]\s+)?/,
  /^\s{0,3}(?:[-*_]\s*){3,}$/,
  /^\s*(?:```|~~~).*$/,
  /^\s*\|?\s*:?-{3,}:?\s*(?:\|\s*:?-{3,}:?\s*)+\|?\s*$/,
] as const;

function plainLine(line: string) {
  let text = line;
  for (const pattern of blockMarkdown) {
    text = text.replace(pattern, '');
  }
  for (const [pattern, replacement] of inlineMarkdown) {
    text = text.replace(pattern, replacement);
  }
  return text.replace(/\s+/g, ' ').trim();
}

export function deriveNoteSummary(content: string) {
  const [firstLine = '', ...rest] = content.trim().split('\n');
  const title = plainLine(firstLine).slice(0, excerptLength);
  const excerpt = rest
    .map(plainLine)
    .filter(Boolean)
    .join(' ')
    .slice(0, excerptLength);

  return { excerpt, title };
}
