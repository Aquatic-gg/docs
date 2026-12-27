import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import sitemap from '@astrojs/sitemap';
import starlightLinksValidator from 'starlight-links-validator';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ExpressiveCodeTheme } from '@astrojs/starlight/expressive-code';
import { plugins, sectionDepth } from './src/data/plugins.mjs';
import { noindexPaths } from './src/data/noindex.mjs';
import { satteri } from '@astrojs/markdown-satteri';
import { tableScroll } from './src/plugins/tableScroll.mjs';
import deepSea from './src/styles/deep-sea.theme.json' with { type: 'json' };
import deepSeaLight from './src/styles/deep-sea-light.theme.json' with { type: 'json' };

const docsRoot = fileURLToPath(new URL('./src/content/docs', import.meta.url));
const legacyDirs = {
  crates: ['legacy', 'Legacy'],
  npcs: ['legacy-sentinel', 'Legacy (Sentinel)'],
};
const groupLabels = { animations: 'Animations', crate: 'Crate', opening: 'Opening', reward: 'Reward', actions: 'Actions' };

const titleCase = (name) => name.replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
const pageOrder = (file) => Number(/^sidebar:\s*\r?\n\s+order:\s*(\d+)/m.exec(fs.readFileSync(file, 'utf8'))?.[1] ?? Infinity);

// Migrated legacy pages: index first, then pages by sidebar.order and name, then sub-folders as labelled groups.
function legacyItems(dir, slugPrefix, skipDir = null) {
  const entries = fs.readdirSync(dir, { withFileTypes: true }).filter((e) => e.name !== skipDir);
  const pages = entries
    .filter((e) => e.isFile() && e.name.endsWith('.md'))
    .map((e) => e.name.slice(0, -3))
    .sort((a, b) =>
      a === 'index' ? -1 : b === 'index' ? 1 : pageOrder(path.join(dir, a + '.md')) - pageOrder(path.join(dir, b + '.md')) || a.localeCompare(b),
    );
  const groups = entries
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .sort()
    .map((name) => ({
      label: groupLabels[name] ?? titleCase(name),
      collapsed: true,
      items: legacyItems(path.join(dir, name), slugPrefix + '/' + name),
    }));
  return [...pages.map((name) => ({ slug: name === 'index' ? slugPrefix : slugPrefix + '/' + name })), ...groups];
}

const pluginDepth = sectionDepth('plugins');

function pluginGroup({ name, slug: key }) {
  const legacy = legacyDirs[key];
  if (!legacy) return { label: name, badge: pluginDepth, items: [{ autogenerate: { directory: 'plugins/' + key } }] };
  const [folder, label] = legacy;
  const pluginDir = path.join(docsRoot, 'plugins', key);
  const legacyDir = path.join(pluginDir, folder);
  if (!fs.existsSync(legacyDir)) return { label: name, badge: pluginDepth, items: [{ autogenerate: { directory: 'plugins/' + key } }] };
  return {
    label: name,
    badge: pluginDepth,
    items: [
      ...legacyItems(pluginDir, 'plugins/' + key, folder),
      { label, collapsed: true, items: legacyItems(legacyDir, 'plugins/' + key + '/' + folder) },
    ],
  };
}

const site = 'https://docs.aquatic.gg';
// Pages that carry noindex stay out of the sitemap. Declaring the integration here replaces Starlight's own sitemap.
const noindex = new Set(noindexPaths(docsRoot));
const ogImage = `${site}/og.png`;
const ogAlt = 'Aquatic Docs: documentation for the Aquatic Minecraft plugins';

// Shared by every page: social preview, favicon set, manifest. Per-page title and description come from the frontmatter.
const head = [
  { tag: 'meta', attrs: { property: 'og:site_name', content: 'Aquatic Docs' } },
  { tag: 'meta', attrs: { property: 'og:image', content: ogImage } },
  { tag: 'meta', attrs: { property: 'og:image:width', content: '1200' } },
  { tag: 'meta', attrs: { property: 'og:image:height', content: '630' } },
  { tag: 'meta', attrs: { property: 'og:image:alt', content: ogAlt } },
  { tag: 'meta', attrs: { name: 'twitter:image', content: ogImage } },
  { tag: 'meta', attrs: { name: 'twitter:image:alt', content: ogAlt } },
  { tag: 'meta', attrs: { name: 'theme-color', content: '#0a2440' } },
  { tag: 'link', attrs: { rel: 'icon', href: '/favicon-32.png', type: 'image/png', sizes: '32x32' } },
  { tag: 'link', attrs: { rel: 'icon', href: '/favicon.ico', sizes: '16x16 32x32 48x48' } },
  { tag: 'link', attrs: { rel: 'apple-touch-icon', href: '/apple-touch-icon.png', sizes: '180x180' } },
  { tag: 'link', attrs: { rel: 'manifest', href: '/site.webmanifest' } },
  // Paper is light: print always in the light theme, then put the reader's theme back.
  { tag: 'script', content: "let t;addEventListener('beforeprint',()=>{t=document.documentElement.dataset.theme;document.documentElement.dataset.theme='light'});addEventListener('afterprint',()=>{if(t)document.documentElement.dataset.theme=t})" },
];

export default defineConfig({
  site,
  markdown: { processor: satteri({ hastPlugins: [tableScroll] }) },
  integrations: [
    sitemap({ filter: (page) => !noindex.has(new URL(page).pathname) }),
    starlight({
      title: 'Aquatic Docs',
      favicon: '/favicon.svg',
      head,
      customCss: ['./src/styles/dive-cover.css', './src/styles/tokens.css', './src/styles/frame.css', './src/styles/frame-docs.css', './src/styles/fonts.css', './src/styles/theme.css'],
      components: {
        Head: './src/components/Head.astro',
        Header: './src/components/Header.astro',
        Sidebar: './src/components/Sidebar.astro',
        SiteTitle: './src/components/SiteTitle.astro',
        PageTitle: './src/components/PageTitle.astro',
        Footer: './src/components/Footer.astro',
        EditLink: './src/components/EditLink.astro',
      },
      expressiveCode: {
        themes: [deepSea, deepSeaLight].map((theme) => ExpressiveCodeTheme.fromJSONString(JSON.stringify(theme))),
        useStarlightUiThemeColors: false,
        styleOverrides: {
          borderRadius: '0px',
          borderWidth: '2px',
          borderColor: ['#27435f', '#a9c0d3'],
          scrollbarThumbColor: ['#5a7d9f', '#5d7791'],
          scrollbarThumbHoverColor: ['#7fdffe', '#1d4fc4'],
          codeFontFamily: "'JetBrains Mono Variable', 'JetBrains Mono Fallback', ui-monospace, monospace",
          codeFontSize: '14px',
          codeLineHeight: '1.75',
          frames: {
            frameBoxShadowCssValue: 'none',
            editorTabBarBackground: ['#040d17', '#dbe9f5'],
            editorTabBarBorderColor: 'transparent',
            editorTabBarBorderBottomColor: ['#27435f', '#a9c0d3'],
            editorActiveTabBackground: ['#040d17', '#e8f2fa'],
            editorActiveTabForeground: ['#b5c7d9', '#2c4660'],
            editorActiveTabBorderColor: 'transparent',
            editorActiveTabIndicatorTopColor: 'transparent',
            editorActiveTabIndicatorBottomColor: ['#7fdffe', '#1d4fc4'],
            terminalTitlebarBackground: ['#040d17', '#dbe9f5'],
            terminalTitlebarForeground: ['#b5c7d9', '#2c4660'],
            terminalTitlebarBorderBottomColor: ['#27435f', '#a9c0d3'],
            terminalBackground: ['#040d17', '#e8f2fa'],
            inlineButtonForeground: ['#e8f1f8', '#0b2238'],
            inlineButtonBackground: ['#47698c', '#c4d6e5'],
          },
        },
      },
      // From the git history of each page: the CI checkout must be complete (fetch-depth: 0).
      lastUpdated: true,
      disable404Route: true,
      editLink: { baseUrl: 'https://github.com/Aquatic-gg/Docs/edit/main/' },
      social: [
        { icon: 'discord', label: 'Discord', href: 'https://discord.aquatic.gg' },
        { icon: 'github', label: 'GitHub', href: 'https://github.com/Aquatic-gg/Docs' },
      ],
      routeMiddleware: './src/route-data.ts',
      // The unpacked API reference (scripts/build-api-reference.mjs) joins dist/ after the build, so links into it cannot be checked here.
      plugins: [starlightLinksValidator({ exclude: ['/api/*/**'] })],
      sidebar: [
        { label: 'Getting started', badge: '0 m', items: [{ autogenerate: { directory: 'getting-started' } }] },
        {
          label: 'Plugins',
          badge: pluginDepth,
          items: plugins.map(pluginGroup),
        },
        { label: 'Waves', badge: '200 m', items: [{ autogenerate: { directory: 'waves' } }] },
        { label: 'Developer API', badge: '200 m', items: [{ autogenerate: { directory: 'developer-api' } }] },
        { label: 'API reference', badge: '200 m', items: [{ autogenerate: { directory: 'api' } }] },
        { label: 'Contributing', items: [{ autogenerate: { directory: 'contributing' } }] },
      ],
    }),
  ],
});
