# Aquatic documentation

Documentation for the Aquatic plugins and the Waves framework, built with [Astro Starlight](https://starlight.astro.build/).

## Branches

- `starlight` is the branch of this site. Pushes deploy it, pull requests into it get a preview.
- `main` still holds the former Docusaurus site that serves docs.aquatic.gg. It is not touched by this workflow.
- The pages of the former site are kept unmigrated in `legacy/` and are not part of the build.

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
3. Add more pages in the same folder; they appear in the sidebar automatically.
4. Run `npm run build` and fix any broken link before opening a pull request.

## Deployment

`.github/workflows/docs.yml` builds on every push to `starlight` and on pull requests into it, then deploys the `dist` folder to the Cloudflare Pages project `aquatic-docs`. A push publishes the production deployment, a pull request from this repository gets a preview URL posted as a comment. Pull requests from forks only build.

Repository secrets used by the deploy job: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`. While they are missing the deploy job logs a notice and skips.

## License

MIT, see `LICENSE`.
