import { defineRouteMiddleware } from '@astrojs/starlight/route-data';

type Entry = { type: 'link'; href: string; isCurrent: boolean } | { type: 'group'; entries: Entry[] };

const hasCurrent = (entry: Entry): boolean =>
  entry.type === 'link' ? entry.isCurrent : entry.entries.some(hasCurrent);

const links = (entries: Entry[]): { href: string }[] =>
  entries.flatMap((entry) => (entry.type === 'link' ? [entry] : links(entry.entries)));

// The sidebar shows only the section the page belongs to; for the "Plugins" group that is one plugin.
// The plugin switcher in the header (and the mobile menu) is the way to another plugin.
export const onRequest = defineRouteMiddleware((context) => {
  const route = context.locals.starlightRoute;
  const top = (route.sidebar as Entry[]).find(hasCurrent);
  if (!top) return;
  const own = top.type === 'group' && route.id.startsWith('plugins/') ? (top.entries.find(hasCurrent) ?? top) : top;
  route.sidebar = [own] as typeof route.sidebar;

  // Previous/next stay inside the section instead of walking into the next plugin.
  const inside = new Set(links([own]).map((link) => link.href));
  const { prev, next } = route.pagination;
  route.pagination = {
    prev: prev && inside.has(prev.href) ? prev : undefined,
    next: next && inside.has(next.href) ? next : undefined,
  };
});
