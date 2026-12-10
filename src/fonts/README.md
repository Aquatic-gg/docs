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
