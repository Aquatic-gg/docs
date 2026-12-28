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
npm run build    # checks, type check, build, search index and link checks into dist/
npm test         # unit tests of the check scripts
npm run check:a11y  # Lighthouse accessibility floor on the built site (Lighthouse from devDependencies, needs Chrome)
npm run check:layout  # Chrome layout check of the built site: tables and code blocks stay clear of the sidebar and the "On this page" column (needs Chrome)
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
  contributing/       the contribution guide and the plugin page template
templates/plugin/     the six pages of a plugin's documentation, to copy
astro.config.mjs      title, sidebar, legacy folders
src/data/plugins.mjs  the plugin list and its categories (switcher, landing grid)
src/route-data.ts     narrows the sidebar to the current plugin
```

## Navigation

Search results are titled `<Plugin> · <Page>` and can be filtered by plugin (Pagefind `section` filter, set in `src/components/PageTitle.astro`); the breadcrumb links every level that has a page. External links (Discord, the docs repository) live in `src/data/links.mjs`. Above 90rem the whole page (header, sidebar, content, table of contents) is one centred frame. From 50rem up the sidebar has no board of its own: it stands in the water and ends above the sea floor (`--aq-sea-end` in `src/styles/water.css` is the height of the floor with the footer line; `npm run check:layout` checks it).

Two levels: the header holds a plugin switcher (one wide panel: a rail of guides on the left, one column per plugin category next to it, a type-to-filter field on top; the same groups stacked in one column sit at the top of the mobile menu), and the sidebar lists only the pages of the current plugin or guide. The sidebar is narrowed by a Starlight route middleware (`src/route-data.ts`), so the Starlight sidebar component itself is not copied.

## Add a plugin section

1. Create `src/content/docs/plugins/<name>/index.md` (lowercase folder name) with a `title`, a `description` and a `status` in the frontmatter (see "Plugin status").
2. Add one entry (`name`, `slug` = the folder name, `blurb`, `icon` = `/icons/<slug>.svg` (see "Plugin icons") and an optional `tagline`, a shorter line for the switcher) to a category in `src/data/plugins.mjs`; to add a category, add an object to `categories`. That single list builds the header plugin switcher, the landing grid, the sidebar and the breadcrumb. A plugin's sidebar is generated from its folder.
3. Add more pages in the same folder; they appear in the sidebar automatically. For plugins with a legacy folder (see `legacyDirs` in `astro.config.mjs`) new pages show before the collapsed Legacy group.
4. Draw its icon (next section), run `npm run build` and fix any broken link before opening a pull request.

## Brand files, structured data and fonts

- `python scripts/brand-assets.py` (needs `pip install pillow fonttools brotli`) regenerates the brand files in `public/` from `public/aquatic.svg` and `public/favicon.svg`: `og.png`, `favicon-32.png`, `favicon.ico` (16/32/48, from the 16 x 16 drawing), `apple-touch-icon.png` and the manifest icons including the maskable one (the mark on a solid navy tile). The outputs are committed; run it only when the emblem or palette changes.
  - `public/aquatic.svg` (26 x 26, shown at that size in the header and the footers) is the Website's logo, `design/img/aquatic.svg` there, pixel for pixel: a drop with the outline drawn into it. `npm run icons` writes it from the grid `scripts/icons/aquatic.txt` and `public/favicon.svg` (16 x 16, the tab icon) from the small version drawn for it, `scripts/icons/aquatic-small.txt`. When the Website's logo changes, copy its pixels into the first grid, redraw the second one and run both commands again.
  - `public/waves.svg` is the **Waves framework** icon and stays on the Waves page and its landing card only.
- Structured data lives in `src/structured-data.ts`: the home page carries Organization and WebSite with a SearchAction (`/?q=<term>` opens the search with the term, `src/components/SearchQuery.astro`), every other page BreadcrumbList and TechArticle, each once. The TechArticle carries `dateModified` (ISO 8601) from Starlight's last-updated date, which comes from git history, so the checkout must not be shallow. `node scripts/check-seo.mjs` (after a build) parses and counts them and checks the dates.
- `src/route-data.ts` preloads the web font used above the fold (Inter, latin subset). Monocraft is inlined into the CSS by Vite, and the mono face is only small UI text and code that its metric-matched fallback holds in place, so neither is preloaded; every face uses `font-display: swap` with a metric-matched fallback (`src/styles/fonts.css`).

## Website tokens and pixel frame

`src/styles/tokens.css` and `src/styles/frame.css` mirror the Aquatic Website's `design/tokens.css` and `frontend/src/styles/frame.css` (there is no cross-repo import). Docs boxes are not rounded: like the Website they are framed one art pixel thick with the four corner pixels left out. `frame.css` holds the explanation and the `--frame-line` property only; the mechanism and the Docs selector list, the raised and lifted faces, the Copy button and the squared Starlight corners are Docs' own in `src/styles/frame-docs.css` (loaded right after it). To resync, copy the Website's `tokens.css` whole; of its `frame.css` copy only the leading comment and the `@property` block, never the `:where(.btn, .skip-link, ...)` selector block (it would frame Docs' own `.btn`, `.tag` and `.card`); carry any change of the Website's frame mechanism into `frame-docs.css` keeping the Docs selector list (print needs no list: the border colour is `var(--frame-print, transparent)` and the print block in `theme.css` sets `--frame-print`), then run `npm run build`; `theme.css` only derives its colours from the tokens. Print and Windows forced colors are checked on the built site (the Pagefind dialog only exists after a build): the print block of `theme.css` drops backgrounds and the sea, lets long tables flow across pages and turns the landing into plain text, and the `forced-colors` blocks repaint what Pagefind and the Starlight asides draw as masks or backgrounds. The light theme palette is Docs' own.

## Plugin icons

Every plugin has a pixel icon, shown in the switcher, the landing grid and above the plugin page title. Draw only the picture; the outline is generated, so all icons follow one rule.

1. Copy `scripts/icons/crates.txt` to `scripts/icons/<slug>.txt` and redraw it: **20 columns x 17 rows**, one character per pixel, `.` = transparent. Characters are colours of `scripts/icons/palette.json` (`0` black and `1` white are allowed inside the drawing). Rows starting with `;` are comments.
2. The generator adds a 2 px frame: a 1 px black outline around the silhouette, then a 1 px white outline around that, on a **24 x 21** canvas (the grid of `public/waves.svg`). Never draw the outline by hand. The brand grids (`scripts/icons/aquatic*.txt`) carry their own outline and get no frame.
3. Shade with the palette ramps (4 to 7 tones, light to dark: `a`-`e`, `z` blue (`#` and `2`-`9` are the tones of the brand mark), `f`-`i` gold, `j`-`m` wood, `n`-`q` silver, `r`-`u` red, `v`-`y` green, `A`-`D` purple, `E`-`H` skin, `I`-`L` teal, `M`-`P` orange, `Q`-`T` cream, `U`-`X` pink). One light direction for all icons: **top left**, so highlights sit top left and the dark tones bottom right. Use a few colours, no anti-aliasing and no single-pixel noise, and give the silhouette a shape that reads at 24 x 21.
4. `npm run icons` writes `public/icons/<slug>.svg` and the review page `public/icons/review.html` (every icon at 16 px, 1x, 32 px, 2x and 4x on the dark and the light background; not linked from the site, `noindex`). Judge the icon there on both backgrounds.
5. Show the icons only at whole multiples of 24 x 21 with `image-rendering: pixelated`. `npm run build` fails when the committed SVGs are out of date with the `.txt` sources.

## Plugin status

Every plugin index page states its stage in the frontmatter, and the build fails when it is missing. The one status shows as a chip in the header switcher, the landing grid and the plugin page.

| `status` | Meaning | The plugin page |
| --- | --- | --- |
| `available` | Released; the pages document the current version. | A chip and a one-line note above the content. |
| `beta` | Usable, but options and behaviour may still change. | A note with a link to report problems on Discord. |
| `soon` | In development, no documentation yet. | The "Documentation coming" panel, which lists the `planned` frontmatter bullets (`planned: ["..."]`), links Discord for news and has no other content. The page carries `noindex` and stays out of the sitemap (`src/data/noindex.mjs`). |

The vocabulary and its texts live in `src/data/status.mjs`. Change the `status` when the plugin ships; moving from `soon` to `beta` or `available` also means adding its pages.

## The sea

The site is one column of the Website's sea, drawn with pictures and CSS only: no 3D library and no animation loop in the documentation.

- **Landing** (`Landing.astro`, `src/styles/landing.css`): pre-rendered stills of the Website's own voxel scene in `src/assets/sea/`. `hero` and the upright `hero-tall` for phones are the picture above the fold, and only the one that fits is loaded; `turtle` is a cut-out that drifts over it, `swell` the waterline a moment later, `reef` and `floor` the bands below (`-tall`: the part of them a phone shows), `view-*` the windows of the entry cards. Every picture is there in several widths (`<name>-<width>.avif`, up to 5120 px, and a WebP for browsers without AVIF); `SeaPicture.astro` offers them all and `sizes` says how wide the picture is drawn, so the pixel edges stay sharp on a large or dense screen. Change `sizes` together with the width in `landing.css`. When the Website's scene changes, capture it again as the head of `scripts/sea-pictures.mjs` says and run `node scripts/sea-pictures.mjs <folder with the captures>`; a wider picture needs a larger capture, never an enlarged one. Keep a phone under 150 kB of pictures above the fold.
- **Articles** (`src/styles/water.css`): the dark theme is under water (surface and light shafts at the top, deep water at the end), the light theme above it (pale sky with block clouds, a waterline at the end). Both end on the same sea floor (`seabed.webp`) with the footer (`TwoColumnContent.astro`). The first page of a section has a strip of the sea above its title (`SectionBanner.astro`, `banner-*-2160.webp`, scaled down by the build): the deeper the section, the deeper the picture. `surface.svg`, `waterline.svg` and `clouds.svg` in `src/assets/ui/` are tiles of whole pixels.
- **Buttons** (`src/styles/button.css`): `.aq-button` stretches the Website's pixel buttons (`src/assets/ui/button-*.png`, lettering removed) to its label.
- **Always dark**: the header bar, the code blocks (`src/styles/deep-sea.theme.json`) and the footer look the same in both themes.
- **Transitions**: between the Website and the documentation a curtain of water rises over the page and drains on the other side (`src/scripts/dive-cover.js`, `src/styles/dive-cover.css`). Both sites carry the same two files, so change them together. The origins it runs between are `websiteOrigins` in `src/data/links.mjs`, passed on in `data-peers` by `Head.astro`. From page to page inside the documentation only the reading column moves (turned on in `Head.astro`, drawn in `water.css`).
- Every movement sits inside `@media (prefers-reduced-motion: no-preference)`; without it the site is still and complete.

## Legacy pages and redirects

The pages of the former Docusaurus site that still describe a kept plugin live in a `legacy/` folder of that plugin (Crates) or in `plugins/npcs/legacy-sentinel/` (Sentinel, the earlier NPC plugin). Each carries a banner saying it documents the previous release, not the recode.

`public/_redirects` sends every old docs.aquatic.gg URL to its migrated page, or to the nearest section for dropped pages. `scripts/legacy-urls.txt` lists the old public URLs; `npm run build` ends with `scripts/check-redirects.mjs`, which fails when a listed URL has no redirect (with and without trailing slash) or a redirect target is not in `dist/`.

## Plugins that are not public

Only the plugins in `src/data/plugins.mjs` are documented here. A plugin that is not announced stays out of this public repository entirely: no page, icon, data row, comment or test names it. `scripts/check-hidden.mjs` ends `npm run build` and fails when a file of the repository, a file path, or a file of `dist/` (including the search index) holds a name from its deny-list, also inside a longer word, and prints the file and line. The list is stored as SHA-256 hashes so the checker does not leak what it guards; a plain English word on it (a name that is also a common word) is fixed by rewording the page; `node scripts/check-hidden.mjs --hash <name>` prints the line to add. Old URLs of a removed plugin get no redirect (a redirect rule would name it); they show the generic not-found page. Restoring a plugin means re-adding its row and pages and removing its hash.

## Checks

`npm run build` runs these in order and stops at the first failure; CI (`.github/workflows/docs.yml`) runs the same, then `scripts/check-seo.mjs` and the accessibility audit.

| Check | Fails when |
| --- | --- |
| `scripts/check-content.mjs` (before the build) | a page under `src/content/docs/` has no `title`, or no `description` (pages in a `legacy/` folder need only a title); a raster image in `public/` or `src/` is over 250 KB, an SVG over 100 KB; two headings of a page (h2 and h3, the ones "On this page" lists) read alike, such as `History` and `history`; the `index` page of a group (a folder with other pages beside it) has no `sidebar.order` or one that is not below its sibling pages. |
| starlight-links-validator | an internal link in Markdown is broken. |
| `scripts/check-redirects.mjs` | an old public URL has no redirect, or a redirect target is not built. |
| `scripts/check-hidden.mjs` | the repository or `dist/` names a plugin that is not public (see "Plugins that are not public"). |
| `scripts/check-links.mjs` | a link in a component (the whole landing page and the chrome of every page: header, switcher, sidebar, footer, 404) points to no page, file, redirect source or `#id`. The error names the file and the URL. |
| `scripts/check-markup.mjs` | the plugin switcher is in a page more than once, a page has not exactly one `h1` or skips a heading level, a `<nav>` has no name or shares it with another, or an `id` repeats. |
| `scripts/check-seo.mjs` | titles, descriptions, canonical URLs, sitemap, robots or headers are off, a TechArticle `dateModified` is not an ISO 8601 date, no article has one, or the checkout is shallow or not a git repository (page dates come from git history: CI needs `fetch-depth: 0`). |
| `scripts/check-a11y.mjs` (`npm run check:a11y`) | Lighthouse accessibility is under 95 on the landing page, a content page, a plugin page, a legacy page, the 404 page or the component demo, in the dark or the light scheme. It lists the failing audits. |
| `scripts/check-layout.mjs` (`npm run check:layout`) | in Chrome at 360, 768, 1280, 1820 and 1920 px (and 1280 × 520), dark and light: the page scrolls sideways, a table, code block or image is painted under the sidebar or "On this page" or leaves the content column, a table wider than its column does not scroll in its own box, the Description column of a table keeps under 40 % at 1280 px and wider, the sidebar's column runs into the sea floor, "On this page" is taller than the window or lists two entries that read alike. It names the page, the width, the scheme and the element. |

`npm test` covers the check scripts with failing inputs (`scripts/*.test.mjs`). `.github/workflows/links.yml` checks external links every Monday and on demand with [lychee](https://github.com/lycheeverse/lychee); dead links open or update one issue labelled `link-check`.

`/design-demo/` renders every component in one page (headings, asides, lists, table, code, steps, cards, tabs, badges, file tree) for reviewing a style change in both themes; it is `noindex` and out of the sitemap and the search index.

## API reference

The generated reference is committed nowhere. Each module publishes a Dokka javadoc jar with its release
(`<module>-<version>-javadoc.jar`, GitHub Packages Maven registry), and `npm run build:api` (`scripts/build-api-reference.mjs`) downloads
the jars the manifest `src/data/api-reference.json` lists, unpacks them to `dist/api/<project>/<module>/<version>/` and adds a
`latest` alias (a redirect rule in `dist/_redirects` plus a stub page per module). The `/api/` index page is rendered from the same
manifest. The step runs in CI after `npm run build`, `check-seo` and the accessibility audit, so the Dokka markup stays out of those
checks; `check-hidden` runs over the result.

**Manifest.** One entry per project (`id`, `name`, `registry`, `group`, `modules`, `versions`). A project with an empty
`versions` is skipped, so the build passes before the first release. **Publishing a release is one line:** add its version
to `versions` (`"versions": ["0.1.0"]`). Add it once the release is out, because a listed version whose jar is missing fails every build. Only releases are listed, never a `-SNAPSHOT`. A missing or unreadable jar fails the
build and names the project, module and version.

**Modules.** A module's reference is published whole, so a module whose API names a plugin that is not public yet cannot be listed:
`check-hidden` fails and the message names the modules to take out. Check the javadoc of a new release before adding it.

**Token.** The registry needs a token that can read packages: the build takes it from `PACKAGES_READ_TOKEN` (the repository secret in
CI) and never prints it. Fork pull requests have no secret, so they skip this step.

**Release trigger.** A release workflow sends `repository_dispatch` of type `api-release` to this repository
(`client_payload`: `repository`, `version`, `tag`, `sha`). The workflow rebuilds and deploys `main`; it warns when the version is not
in the manifest (`scripts/check-release-announced.mjs`), because the manifest decides what is published.

**Try it locally.** Put jars in the Maven layout (`<dir>/gg/aquatic/waves/<module>/<version>/<module>-<version>-javadoc.jar`) and run
`npm run build && node scripts/build-api-reference.mjs --manifest <manifest> --source <dir>`.

**Limits.** Cloudflare Pages accepts 20,000 files per deployment and 25 MiB per file: the script fails above the first (and warns at
80 %) and refuses a larger file. Links between Waves modules are not generated, because the Dokka configuration of Waves does not
link its modules to each other. Dokka pages are not in the search index or the sitemap.

## Deployment

`.github/workflows/docs.yml` builds on every push to `main` and on pull requests into it, then deploys the `dist` folder to the Cloudflare Pages project `aquatic-docs`. A push publishes the production deployment, a pull request from this repository gets a preview URL posted as a comment. Pull requests from forks only build.

Repository secrets used by the deploy job: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`; the API reference step uses `PACKAGES_READ_TOKEN`. While the Cloudflare secrets are missing the deploy job logs a notice and skips. `PACKAGES_READ_TOKEN` is read only when a version is listed in the manifest: then a missing token fails the build.

## License

MIT, see `LICENSE`.
