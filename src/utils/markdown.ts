export type Block =
  | { type: 'h2' | 'h3' | 'p' | 'code'; text: string }
  | { type: 'ul'; items: string[] }
  | { type: 'ol'; items: string[]; start: number };

export type InlinePart =
  | { type: 'text' | 'bold' | 'code'; text: string }
  | { type: 'link'; text: string; href: string };

/** Split the small Markdown subset used by articles into blocks. */
export function parseBlocks(content: string): Block[] {
  const blocks: Block[] = [];
  let code: string[] | null = null;
  // A list continues only while its lines follow each other.
  let list: Extract<Block, { items: string[] }> | null = null;

  for (const line of content.split(/\r?\n/)) {
    if (line.startsWith('```')) {
      if (code) {
        blocks.push({ type: 'code', text: code.join('\n') });
        code = null;
      } else {
        code = [];
      }
      list = null;
      continue;
    }
    if (code) {
      code.push(line);
      continue;
    }

    const bullet = line.match(/^[-*]\s+(.*)$/);
    const numbered = line.match(/^(\d+)\.\s+(.*)$/);
    if (bullet) {
      if (list?.type !== 'ul') {
        list = { type: 'ul', items: [] };
        blocks.push(list);
      }
      list.items.push(bullet[1]);
      continue;
    }
    if (numbered) {
      if (list?.type !== 'ol') {
        list = { type: 'ol', items: [], start: Number(numbered[1]) };
        blocks.push(list);
      }
      list.items.push(numbered[2]);
      continue;
    }

    list = null;
    if (line.startsWith('### ')) blocks.push({ type: 'h3', text: line.slice(4) });
    else if (line.startsWith('## ')) blocks.push({ type: 'h2', text: line.slice(3) });
    else if (line.trim()) blocks.push({ type: 'p', text: line });
  }
  // Keep the text of a code block whose closing fence is missing.
  if (code) blocks.push({ type: 'code', text: code.join('\n') });
  return blocks;
}

/** Split a line into plain text, **bold**, `code` and [links](url). */
export function parseInline(text: string): InlinePart[] {
  const parts: InlinePart[] = [];
  let last = 0;
  for (const m of text.matchAll(/`([^`]+)`|\*\*(.+?)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g)) {
    if (m.index > last) parts.push({ type: 'text', text: text.slice(last, m.index) });
    if (m[1] !== undefined) parts.push({ type: 'code', text: m[1] });
    else if (m[2] !== undefined) parts.push({ type: 'bold', text: m[2] });
    else parts.push({ type: 'link', text: m[3], href: m[4] });
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push({ type: 'text', text: text.slice(last) });
  return parts;
}
