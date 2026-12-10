---
title: Contributing
description: How to propose changes to this documentation.
---

The documentation lives in the [Aquatic-gg/Docs](https://github.com/Aquatic-gg/Docs) repository on the `starlight` branch.

## Make a change

1. Fork the repository and create a branch from `starlight`.
2. Edit or add Markdown files under `src/content/docs/`.
3. Run `npm ci` and `npm run build` locally. The build fails on broken internal links.
4. Open a pull request into `starlight`. Pull requests from this repository get a preview site.

## Writing guidelines

- Describe what the released plugin does today. Do not document planned features.
- Keep pages short and put each topic on its own page.
- Give every page a `title` and a `description`.
- Link to other pages with absolute paths such as `/waves/`.

## Add a plugin section

See the README of the repository for the exact steps.
