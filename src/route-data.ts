import { defineRouteMiddleware, type StarlightRouteData } from '@astrojs/starlight/route-data';
import { structuredData } from './structured-data';
import inter from '@fontsource-variable/inter/files/inter-latin-wght-normal.woff2?url';
import spaceGrotesk from '@fontsource-variable/space-grotesk/files/space-grotesk-latin-wght-normal.woff2?url';
import { isNoindexStatus } from './data/status.mjs';

type Entry = StarlightRouteData['sidebar'][number];
type Link = Extract<Entry, { type: 'link' }>;

const hasCurrent = (entry: Entry): boolean =>
  entry.type === 'link' ? entry.isCurrent : entry.entries.some(hasCurrent);

const links = (entries: Entry[]): Link[] =>
  entries.flatMap((entry) => (entry.type === 'link' ? [entry] : links(entry.entries)));

type TocItems = NonNullable<StarlightRouteData['toc']>['items'];
const tocEntries = (items: TocItems): number => items.reduce((sum, item) => sum + 1 + tocEntries(item.children), 0);

// Legacy pages (folders `legacy` and `legacy-<name>`) are migrated as they were and are not being developed further.
const isLegacy = (id: string) => /(^|\/)legacy(-[^/]+)?(\/|$)/.test(id);

// The web fonts the first screen of every page is set in (body, headings). Monocraft is small enough for Vite to inline it into
// the CSS (no request, nothing to preload). The mono face is only small UI text (kbd, labels, breadcrumbs, code): with swap and
// its metric-matched fallback it neither shifts the layout nor decides the largest paint, so it stays on demand. A font request
// is always anonymous CORS, even from the same origin, hence the crossorigin attribute.
const preloadFonts = [inter, spaceGrotesk].map((href) => ({
  tag: 'link' as const,
  attrs: { rel: 'preload', as: 'font', type: 'font/woff2', href, crossorigin: '' },
}));

// The sidebar shows only the section the page belongs to; for the "Plugins" group that is one plugin.
// The plugin switcher in the header (and the mobile menu) is the way to another plugin.
export const onRequest = defineRouteMiddleware(async (context) => {
  const route = context.locals.starlightRoute;
  // The description is the search result and link preview text: a page without one fails the build.
  if (!route.entry.data.description?.trim() && !isLegacy(route.id)) {
    throw new Error(`${route.id}: the frontmatter has no description`);
  }
  route.head.push(...preloadFonts);
  // "On this page" with a single entry (only "Overview") is an empty box: the page has no TOC at all then.
  if (route.toc && tocEntries(route.toc.items) < 2) route.toc = undefined;
  if (context.site && route.id !== '404') route.head.push(...(await structuredData(route, context.site, context.url.pathname)));
  const top = route.sidebar.find(hasCurrent);
  if (!top) return;
  const own = top.type === 'group' && route.id.startsWith('plugins/') ? (top.entries.find(hasCurrent) ?? top) : top;
  route.sidebar = [own];

  // A plugin whose docs are not written yet (status soon) is kept out of search engines.
  const status = route.entry.data.status;
  if (isNoindexStatus(status)) route.head.push({ tag: 'meta', attrs: { name: 'robots', content: 'noindex' } });

  // Previous/next stay inside the section instead of walking into the next plugin.
  const inside = new Set(links([own]).map((link) => link.href));
  const { prev, next } = route.pagination;
  route.pagination = {
    prev: prev && inside.has(prev.href) ? prev : undefined,
    next: next && inside.has(next.href) ? next : undefined,
  };
});
