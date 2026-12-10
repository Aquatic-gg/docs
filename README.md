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
astro.config.mjs      title, sidebar, plugins
```

## Add a plugin section

1. Create `src/content/docs/plugins/<name>/index.md` (lowercase folder name) with a `title` and `description` in the frontmatter.
2. Add the plugin name to the `plugins` list at the top of `astro.config.mjs`. The sidebar entry is generated from the folder.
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
