---
title: Contributing
description: How to propose changes to this documentation.
sidebar:
  label: Overview
  order: 1
---

The documentation lives in the [Aquatic-gg/Docs](https://github.com/Aquatic-gg/Docs) repository on the `main` branch.

## Make a change

1. Fork the repository and create a branch from `main`.
2. Edit or add Markdown files under `src/content/docs/`.
3. Run `npm ci` and `npm run build` locally. The build fails on broken internal links.
4. Open a pull request into `main`. Pull requests from this repository get a preview site.

## Writing guidelines

- Describe what the released plugin does today. Do not document planned features.
- Keep pages short and put each topic on its own page.
- Give every page a `title` and a one-sentence `description` (the build fails without one, except under `legacy` folders; it is the search result and link preview text).
- Link to other pages with absolute paths such as `/waves/`.

## Add a plugin section

See the README of the repository for the exact steps.

## Write a plugin page

Every plugin uses the same six pages: overview, installation, configuration, commands, permissions and API. Copy `templates/plugin/` to the plugin's folder and fill it in; commands and permissions are tables built from frontmatter, code blocks carry their file name and use tabs for Gradle and Maven or Spigot and Paper. The page [Plugin page template](/contributing/plugin-pages/) shows each of them working.
