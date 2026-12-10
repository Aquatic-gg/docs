// Review page for the plugin icons: every icon at several sizes on both A2 backgrounds. Not in the sitemap (noindex, outside Starlight).
export function reviewPage(plugins) {
  const sizes = [
    ['16 px', 'height:16px'],
    ['1x', 'height:21px'],
    ['32 px', 'height:32px'],
    ['2x', 'height:42px'],
    ['4x', 'height:84px'],
  ];
  const tile = (p) =>
    `<figure><div class="row">${sizes.map(([label, style]) => `<span><img src="${p.slug}.svg" alt="" style="${style}"><small>${label}</small></span>`).join('')}</div><figcaption>${p.name}</figcaption></figure>`;
  const panel = (cls, title) =>
    `<section id="${cls}" class="${cls}"><h2>${title}</h2><div class="grid">${plugins.map(tile).join('')}</div></section>`;
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex,nofollow">
<title>Plugin icons - review</title>
<style>
body{margin:0;font:13px/1.4 system-ui,sans-serif}
section{padding:20px 24px}
body:has(:target) section:not(:target){display:none}
h2{margin:0 0 12px;font-size:14px}
.dark{background:#08192b;color:#e8f1f8}.dark figure{background:#0d2238;border-color:#27435f}
.light{background:#f4f9fd;color:#0b2238}.light figure{background:#fff;border-color:#c4d6e5}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(420px,1fr));gap:12px}
figure{margin:0;padding:10px 12px;border:1px solid;border-radius:8px}
.row{display:flex;align-items:flex-end;gap:14px;min-height:90px}
.row span{display:flex;flex-direction:column;align-items:center;gap:4px}
img{image-rendering:pixelated;display:block}
small{opacity:.6;font-size:10px}
figcaption{margin-top:6px;font-weight:600}
</style></head><body>
${panel('dark', 'Dark - bg #08192b, surface #0d2238')}
${panel('light', 'Light - bg #f4f9fd, surface #ffffff')}
</body></html>
`;
}
