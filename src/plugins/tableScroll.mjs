// A Sätteri (hast) plugin for Markdown and MDX: every table sits in a box that scrolls sideways when the table is wider than
// the column, so a wide table never runs under the "On this page" column and a keyboard reaches it (tabindex, a name).
// Long identifiers in cells may break at their separators (src/data/breakable.mjs), so most tables fit without scrolling.
// The CommandTable and PermissionTable components render the same box themselves.
import { breakParts } from '../data/breakable.mjs';

const find = (node, tag) =>
  (node.children ?? []).flatMap((child) => (child.type !== 'element' ? [] : child.tagName === tag ? [child] : find(child, tag)));

function tableName(table, ctx) {
  const caption = find(table, 'caption')[0];
  if (caption) return ctx.textContent(caption).trim();
  const heads = find(table, 'th').map((th) => ctx.textContent(th).trim()).filter(Boolean);
  return heads.length ? `Table: ${heads.join(', ')}` : 'Table';
}

function inCell(node, ctx) {
  for (let parent = ctx.parent(node); parent?.type === 'element'; parent = ctx.parent(parent)) {
    if (parent.tagName === 'td' || parent.tagName === 'th') return true;
    if (parent.tagName === 'table') return false;
  }
  return false;
}

export const tableScroll = {
  name: 'table-scroll',
  element: [
    {
      filter: ['table'],
      visit(node, ctx) {
        ctx.wrapNode(node, {
          type: 'element',
          tagName: 'div',
          properties: { className: ['aq-table-scroll'], role: 'region', tabIndex: 0, ariaLabel: tableName(node, ctx) },
          children: [],
        });
      },
    },
    {
      filter: ['code'],
      visit(node, ctx) {
        const [only, ...more] = node.children ?? [];
        if (more.length || only?.type !== 'text' || !inCell(node, ctx)) return;
        const parts = breakParts(only.value);
        if (parts.length < 2) return;
        ctx.replaceNode(node, {
          type: 'element',
          tagName: 'code',
          properties: { className: ['aq-break'] },
          children: parts.flatMap((part, i) => [
            ...(i ? [{ type: 'element', tagName: 'wbr', properties: {}, children: [] }] : []),
            { type: 'text', value: part },
          ]),
        });
      },
    },
  ],
};
