import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import starlightLinksValidator from 'starlight-links-validator';
import fs from 'node:fs';
import path from 'node:path';

const plugins = [
  'Crates',
  'Currencies',
  'EventsMania',
  'Cinematics',
  'Weather',
  'Holograms',
  'Menus',
  'PlayerHolograms',
  'Dialogues',
  'NPCs',
  'ParticleEmitter',
  'Nametags',
  'Hoverboards',
  'Gliders',
];

const docsRoot = path.resolve('src/content/docs');
const legacyDirs = {
  crates: ['legacy', 'Legacy'],
  dialogues: ['legacy', 'Legacy'],
  eventsmania: ['legacy', 'Legacy'],
  npcs: ['legacy-sentinel', 'Legacy (Sentinel)'],
};
const groupLabels = { animations: 'Animations', crate: 'Crate', opening: 'Opening', reward: 'Reward', actions: 'Actions' };

const titleCase = (name) => name.replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
const pageOrder = (file) => Number(/^sidebar:\s*\r?\n\s+order:\s*(\d+)/m.exec(fs.readFileSync(file, 'utf8'))?.[1] ?? Infinity);

// Migrated legacy pages: index first, then pages by sidebar.order and name, then sub-folders as labelled groups.
function legacyItems(dir, slugPrefix) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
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

function pluginGroup(name) {
  const key = name.toLowerCase();
  const legacy = legacyDirs[key];
  if (!legacy) return { label: name, items: [{ autogenerate: { directory: 'plugins/' + key } }] };
  const [folder, label] = legacy;
  return {
    label: name,
    items: [
      { slug: 'plugins/' + key },
      { label, collapsed: true, items: legacyItems(path.join(docsRoot, 'plugins', key, folder), 'plugins/' + key + '/' + folder) },
    ],
  };
}

export default defineConfig({
  site: 'https://aquatic-docs.pages.dev',
  integrations: [
    starlight({
      title: 'Aquatic',
      logo: { src: './src/assets/logo.png', alt: 'Aquatic' },
      favicon: '/favicon.ico',
      disable404Route: true,
      editLink: { baseUrl: 'https://github.com/Aquatic-gg/Docs/edit/main/' },
      social: [{ icon: 'github', label: 'GitHub', href: 'https://github.com/Aquatic-gg' }],
      plugins: [starlightLinksValidator()],
      sidebar: [
        { label: 'Getting started', items: [{ autogenerate: { directory: 'getting-started' } }] },
        { label: 'Waves', items: [{ autogenerate: { directory: 'waves' } }] },
        {
          label: 'Plugins',
          items: plugins.map(pluginGroup),
        },
        { label: 'Developer API', items: [{ autogenerate: { directory: 'developer-api' } }] },
        { label: 'Contributing', slug: 'contributing' },
      ],
    }),
  ],
});
