import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import starlightLinksValidator from 'starlight-links-validator';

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

export default defineConfig({
  site: 'https://aquatic-docs.pages.dev',
  integrations: [
    starlight({
      title: 'Aquatic',
      logo: { src: './src/assets/logo.png', alt: 'Aquatic' },
      favicon: '/favicon.ico',
      disable404Route: true,
      editLink: { baseUrl: 'https://github.com/Aquatic-gg/Docs/edit/starlight/' },
      social: [{ icon: 'github', label: 'GitHub', href: 'https://github.com/Aquatic-gg' }],
      plugins: [starlightLinksValidator()],
      sidebar: [
        { label: 'Getting started', items: [{ autogenerate: { directory: 'getting-started' } }] },
        { label: 'Waves', items: [{ autogenerate: { directory: 'waves' } }] },
        {
          label: 'Plugins',
          items: plugins.map((name) => ({
            label: name,
            items: [{ autogenerate: { directory: `plugins/${name.toLowerCase()}` } }],
          })),
        },
        { label: 'Developer API', items: [{ autogenerate: { directory: 'developer-api' } }] },
        { label: 'Contributing', slug: 'contributing' },
      ],
    }),
  ],
});
