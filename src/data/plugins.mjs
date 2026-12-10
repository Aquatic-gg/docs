// Plugin names in display case, in sidebar order. Shared by the config (sidebar) and the header (breadcrumb).
export const plugins = [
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

export function pluginName(folder) {
  return plugins.find((name) => name.toLowerCase() === folder) ?? null;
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
