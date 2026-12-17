# Display font

`monocraft-400.woff2` is [Monocraft](https://github.com/IdreesInc/Monocraft) v4.2.1 (Idrees Hassan), SIL Open Font
License 1.1 (`OFL-Monocraft.txt`), which allows self-hosting and embedding on a public site. The file is the regular
weight cut to Latin (U+0020-007E, Latin-1, a few punctuation marks), no layout features, no hinting:

```
pyftsubset Monocraft.ttf --unicodes="U+0020-007E,U+00A0-00FF,U+0131,U+0152-0153,U+2013-2014,U+2018-201A,U+201C-201E,U+2022,U+2026,U+20AC,U+2122,U+2190-2193" --flavor=woff2 --layout-features='' --no-hinting --desubroutinize
```

The font has no reserved font name. It draws on a 9 px grid per em, so the display sizes in `theme.css` are 18, 27
and 36 px (2x, 3x, 4x); between those the pixels blur. Only the regular weight ships, so display elements set
`font-weight: 400` (a bold request would be synthesised).

# Typefaces in use (DOCS-20 measurement, 2026-12-10)

Three faces ship (Space Grotesk was dropped in DOCS-33 to match the Website: Inter 600 now sets the plugin names and labels). Visible characters per face, counted in the built
pages (desktop width, only text that is rendered, a face counts once its own text is on screen):

| Face | Role | Landing | Plugin page | Getting started | Transfer when loaded (woff2) |
| --- | --- | --- | --- | --- | --- |
| Inter Variable | body text | 1661 | 1366 | 1394 | 48 KB |
| JetBrains Mono Variable | code, labels, chips | 601 | 168 | 156 | 40 KB |
| Monocraft | display headings | 205 | 165 | 170 | 3 KB |

JetBrains Mono (40 KB) is visible in every code block and chip; Inter is the body face.
