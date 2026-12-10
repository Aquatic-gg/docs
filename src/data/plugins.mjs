// The one list of documented plugins. It drives the header switcher, the landing grid, the sidebar and the breadcrumb.
// Add a plugin: one entry in a category below (see README, "Add a plugin section").
//   name   display name; the folder src/content/docs/plugins/<slug>/ holds its pages
//   slug   lowercase folder name
//   blurb  one line, shown in the switcher and on the landing page
//   tagline optional shorter line for the switcher panel; falls back to the blurb
//   chip   'legacy' (documents the released plugin) or 'soon' (the recode is not released)
//          (the chip says whether the released plugin has legacy docs; the `status` in a plugin's index.md says whether the recode is planned, soon or available)
//   icon   path of the pixel icon in public/icons/ (24 x 21, generated from scripts/icons/<slug>.txt; see README, "Plugin icons");
//          required for a plugin (npm run icons fails otherwise); shown in the switcher, the landing grid and the plugin page title.
//          Guides may carry one; without it the switcher slot shows a neutral placeholder
export const categories = [
  {
    title: 'Economy and rewards',
    plugins: [
      { name: 'Crates', slug: 'crates', icon: '/icons/crates.svg', blurb: 'Virtual and physical keys, cinematic openings', tagline: 'Virtual and physical keys', chip: 'legacy' },
      { name: 'Currencies', slug: 'currencies', icon: '/icons/currencies.svg', blurb: 'Virtual and physical money', chip: 'soon' },
      { name: 'EventsMania', slug: 'eventsmania', icon: '/icons/eventsmania.svg', blurb: 'Server events with rewards', chip: 'legacy' },
    ],
  },
  {
    title: 'World and visuals',
    plugins: [
      { name: 'Weather', slug: 'weather', icon: '/icons/weather.svg', blurb: 'Acid rain, meteors, tornadoes, fog', chip: 'soon' },
      { name: 'Holograms', slug: 'holograms', icon: '/icons/holograms.svg', blurb: 'Packet holograms with animations', chip: 'soon' },
      { name: 'Cinematics', slug: 'cinematics', icon: '/icons/cinematics.svg', blurb: 'In-game camera editor and timeline', chip: 'soon' },
      { name: 'ParticleEmitter', slug: 'particleemitter', icon: '/icons/particleemitter.svg', blurb: 'Config-defined particle emitters', chip: 'soon' },
      { name: 'Nametags', slug: 'nametags', icon: '/icons/nametags.svg', blurb: 'Packet-based player nametags', chip: 'soon' },
    ],
  },
  {
    title: 'Players and movement',
    plugins: [
      { name: 'Menus', slug: 'menus', icon: '/icons/menus.svg', blurb: 'Packet menus players build themselves', chip: 'soon' },
      { name: 'PlayerHolograms', slug: 'playerholograms', icon: '/icons/playerholograms.svg', blurb: 'Unlockable lines and text animations', chip: 'soon' },
      { name: 'Dialogues', slug: 'dialogues', icon: '/icons/dialogues.svg', blurb: 'Conversations with players', chip: 'legacy' },
      { name: 'NPCs', slug: 'npcs', icon: '/icons/npcs.svg', blurb: 'Packet NPCs with click actions', chip: 'legacy' },
      { name: 'Hoverboards', slug: 'hoverboards', icon: '/icons/hoverboards.svg', blurb: 'Rideable boards steered by input', chip: 'soon' },
      { name: 'Gliders', slug: 'gliders', icon: '/icons/gliders.svg', blurb: 'Flight physics, upgrades, skins', chip: 'soon' },
    ],
  },
];

// Documentation outside the plugins: the first group of the switcher. `section` is the first path segment of its pages.
export const guides = [
  { name: 'Getting started', section: 'getting-started', href: '/getting-started/', blurb: 'Install and run your first plugin' },
  { name: 'Waves framework', section: 'waves', href: '/waves/', icon: '/waves.svg', blurb: 'The framework under every plugin' },
  { name: 'Developer API', section: 'developer-api', href: '/developer-api/', blurb: 'Build on Waves' },
  { name: 'Contributing', section: 'contributing', href: '/contributing/', blurb: 'Propose changes to these docs' },
];

export const plugins = categories.flatMap((category) => category.plugins);

export function pluginIconOf(folder) {
  return plugins.find((plugin) => plugin.slug === folder)?.icon ?? null;
}

export function pluginName(folder) {
  return plugins.find((plugin) => plugin.slug === folder)?.name ?? null;
}

/** @typedef {{ key: string, name: string, href: string, blurb: string, tagline?: string, chip?: string, icon?: string }} SwitcherItem */

// Link to the plugin grid of the landing page, the last entry of the guides rail in the switcher.
export const allPlugins = { key: 'all-plugins', name: 'All plugins', href: '/#plugins', blurb: 'Every plugin by category' };

// The switcher groups: guides (with "All plugins") first, then the plugin categories, each entry with its href.
/** @type {{ title: string, items: SwitcherItem[] }[]} */
export const switcherGroups = [
  { title: 'Guides', items: [...guides.map((guide) => ({ ...guide, key: guide.section })), allPlugins] },
  ...categories.map((category) => ({
    title: category.title,
    items: category.plugins.map((plugin) => ({ ...plugin, key: 'plugins/' + plugin.slug, href: `/plugins/${plugin.slug}/` })),
  })),
];

// The switcher entry that owns a page id (e.g. "plugins/crates/legacy/foo" -> the Crates entry).
export function currentEntry(id) {
  const [section, folder] = id.split('/');
  const key = section === 'plugins' && folder ? 'plugins/' + folder : section;
  return switcherGroups.flatMap((group) => group.items).find((item) => item.key === key) ?? null;
}

// Depth label of a documentation section: the audience of its pages (0 m owners, 20 m plugins, 200 m developers).
const depths = {
  'getting-started': '0 m',
  plugins: '20 m',
  waves: '200 m',
  'developer-api': '200 m',
};

export function sectionDepth(id) {
  return depths[id.split('/')[0]] ?? null;
}
