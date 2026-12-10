# Aquatic documentation

Documentation for the Aquatic plugins and the Waves framework, built with [Astro Starlight](https://starlight.astro.build/).

## Branches

- `main` is the branch of this site. Pushes deploy it, pull requests into it get a preview.
- The previous Docusaurus site (the old docs.aquatic.gg, with its Dockerfile) is preserved on branch `legacy-docusaurus`.

## Run locally

Requires Node 22 (see `.nvmrc`).

```bash
npm ci
npm run dev      # dev server on http://localhost:4321
npm run build    # type check, build, search index and link check into dist/
npm run preview  # serve the built site
```

`npm run build` fails when an internal link is broken ([starlight-links-validator](https://github.com/HiDeoo/starlight-links-validator)) and builds the [Pagefind](https://pagefind.app/) search index.

## Structure

```
src/content/docs/
  getting-started/    installation and orientation
  waves/              the Waves framework guide
  plugins/<name>/     one folder per plugin
  developer-api/      developer entry point
  contributing.md
astro.config.mjs      title, sidebar, legacy folders
src/data/plugins.mjs  the plugin list and its categories (switcher, landing grid)
src/route-data.ts     narrows the sidebar to the current plugin
```

## Navigation

Search results are titled `<Plugin> · <Page>` and can be filtered by plugin (Pagefind `section` filter, set in `src/components/PageTitle.astro`); the breadcrumb links every level that has a page. External links (Discord, the docs repository) live in `src/data/links.mjs`. Above 90rem the whole page (header, sidebar, content, table of contents) is one centred frame.

Two levels: the header holds a plugin switcher (one wide panel: a rail of guides on the left, one column per plugin category next to it, a type-to-filter field on top; the same groups stacked in one column sit at the top of the mobile menu), and the sidebar lists only the pages of the current plugin or guide. The sidebar is narrowed by a Starlight route middleware (`src/route-data.ts`), so the Starlight sidebar component itself is not copied.

## Add a plugin section

1. Create `src/content/docs/plugins/<name>/index.md` (lowercase folder name) with a `title` and `description` in the frontmatter. An index of a plugin that is not released yet also sets `status: planned` or `status: soon` (`available` once it has pages): the page then shows a status box with a Discord link and carries `noindex` until the status is `available` or removed.
2. Add one entry (`name`, `slug` = the folder name, `blurb`, `chip`, optional `tagline` (a shorter line for the switcher) and `icon`) to a category in `src/data/plugins.mjs`; to add a category, add an object to `categories`. That single list builds the header plugin switcher, the landing grid, the sidebar and the breadcrumb. A plugin's sidebar is generated from its folder.
3. Add more pages in the same folder; they appear in the sidebar automatically. For plugins with a legacy folder (see `legacyDirs` in `astro.config.mjs`) new pages show before the collapsed Legacy group.
4. Run `npm run build` and fix any broken link before opening a pull request.

## Legacy pages and redirects

The pages of the former Docusaurus site that still describe a kept plugin live in a `legacy/` folder of that plugin (Crates, Dialogues, EventsMania) or in `plugins/npcs/legacy-sentinel/` (Sentinel, the earlier NPC plugin). Each carries a banner saying it documents the previous release, not the recode.

`public/_redirects` sends every old docs.aquatic.gg URL to its migrated page, or to the nearest section for dropped pages. `scripts/legacy-urls.txt` lists the old public URLs; `npm run build` ends with `scripts/check-redirects.mjs`, which fails when a listed URL has no redirect (with and without trailing slash) or a redirect target is not in `dist/`.

## Deployment

`.github/workflows/docs.yml` builds on every push to `main` and on pull requests into it, then deploys the `dist` folder to the Cloudflare Pages project `aquatic-docs`. A push publishes the production deployment, a pull request from this repository gets a preview URL posted as a comment. Pull requests from forks only build.

Repository secrets used by the deploy job: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`. While they are missing the deploy job logs a notice and skips.

## License

MIT, see `LICENSE`.
