import { getCollection } from 'astro:content';
import type { StarlightRouteData } from '@astrojs/starlight/route-data';
import { pluginName } from './data/plugins.mjs';
import { discord, githubDocs } from './data/links.mjs';

type HeadEntry = StarlightRouteData['head'][number];

const SITE_NAME = 'Aquatic Docs';
const ogImagePath = '/og.png';
const githubOrg = new URL('/Aquatic-gg', githubDocs).href;

let pageIds: Promise<Set<string>> | undefined;
const knownPages = () => (pageIds ??= getCollection('docs').then((docs) => new Set(docs.map((doc) => doc.id))));

// Same labels as the visible breadcrumb in PageTitle.astro.
const label = (part: string, index: number, parent?: string) =>
  parent === 'plugins' && index === 1
    ? (pluginName(part) ?? part)
    : part.replace(/[-_]+/g, ' ').replace(/^\w/, (c) => c.toUpperCase());

const jsonLd = (data: object): HeadEntry => ({
  tag: 'script',
  attrs: { type: 'application/ld+json' },
  // "<" is escaped so page text can never close the script element.
  content: JSON.stringify(data).replace(/</g, '\\u003c'),
});

/** Organization and WebSite (with the search action) on the home page; BreadcrumbList and TechArticle on every other page. */
export async function structuredData(route: StarlightRouteData, site: URL, pathname: string): Promise<HeadEntry[]> {
  const url = new URL(pathname, site).href;
  const home = new URL('/', site).href;
  const website = { '@type': 'WebSite', name: SITE_NAME, url: home };
  const { title, description } = route.entry.data;

  if (pathname === '/') {
    const organization = {
      '@type': 'Organization',
      '@id': `${home}#organization`,
      name: 'Aquatic',
      url: home,
      logo: new URL('/icon-512.png', site).href,
      sameAs: [discord, githubOrg],
    };
    return [
      jsonLd({
        '@context': 'https://schema.org',
        '@graph': [
          organization,
          {
            ...website,
            '@id': `${home}#website`,
            description,
            inLanguage: 'en',
            publisher: { '@id': organization['@id'] },
            // The home page opens the search with the term already typed in (SearchQuery.astro).
            potentialAction: {
              '@type': 'SearchAction',
              target: { '@type': 'EntryPoint', urlTemplate: `${home}?q={search_term_string}` },
              'query-input': 'required name=search_term_string',
            },
          },
        ],
      }),
    ];
  }

  const parts = route.id.split('/').filter((part) => part !== 'index');
  const known = await knownPages();
  // An ancestor is a breadcrumb stop only when it is a page of its own.
  const stops = parts
    .slice(0, -1)
    .map((part, i) => ({ id: parts.slice(0, i + 1).join('/'), name: label(part, i, parts[0]) }))
    .filter(({ id }) => known.has(id) || known.has(id + '/index'));
  const crumbs = [
    { name: SITE_NAME, item: website.url },
    ...stops.map(({ id, name }) => ({ name, item: new URL(`/${id}/`, site).href })),
    { name: title, item: url },
  ];

  return [
    jsonLd({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: crumbs.map((crumb, i) => ({ '@type': 'ListItem', position: i + 1, name: crumb.name, item: crumb.item })),
    }),
    jsonLd({
      '@context': 'https://schema.org',
      '@type': 'TechArticle',
      headline: title,
      description,
      url,
      // Starlight's last-updated date (git history); undefined drops the key from the JSON.
      dateModified: route.lastUpdated?.toISOString(),
      inLanguage: 'en',
      image: new URL(ogImagePath, site).href,
      isPartOf: website,
    }),
  ];
}
