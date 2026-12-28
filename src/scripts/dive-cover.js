/* The water between aquatic.gg and docs.aquatic.gg (dive-cover.css draws it). The same file serves both sites: keep the two copies equal.
   It is a plain blocking script in <head>, so a page that has to start under water never shows itself first.
     data-peers  origins of the other site, separated by spaces
     data-hold   optional: the most milliseconds a page may stay covered while it prepares itself; it ends the wait with
                 document.dispatchEvent(new Event('dive-cover:ready')) and can ask for the water with 'dive-cover:hold',
                 whichever way the visitor came */
(() => {
  const root = document.documentElement;
  const { peers = '', hold = '0' } = document.currentScript.dataset;
  const origins = peers.split(' ');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const FILL = 600, DRAIN = 950;
  const most = Number(hold) || 1200;
  // Long enough for the water of the page before to arrive, and for a loading screen not to flicker.
  const least = Number(hold) ? 600 : 0;
  // By then dive-cover.css drains the water by itself, and is left to do so.
  const alone = most + 300;
  let timer = 0;

  const originOf = (url) => {
    try { return new URL(url).origin; } catch { return ''; }
  };
  const set = (state) => {
    clearTimeout(timer);
    if (state) root.dataset.diveCover = state;
    else delete root.dataset.diveCover;
  };

  const cover = () => {
    if (still.matches || root.dataset.diveCover === 'hold') return;
    // The first frame waits for the stylesheets, and the water that leaves on its own counts from there too.
    let start = performance.now();
    requestAnimationFrame(() => { start = performance.now(); });
    root.style.setProperty('--dive-alone', `${alone}ms`);
    set('hold');
    // Two frames: the covered page is on the screen before the water moves.
    const release = () => requestAnimationFrame(() => requestAnimationFrame(() => {
      if (root.dataset.diveCover !== 'hold') return;
      if (performance.now() - start < alone) set('in');
      timer = setTimeout(set, DRAIN + 1000);
    }));
    const ready = () => setTimeout(release, Math.max(0, start + least - performance.now()));
    document.addEventListener(Number(hold) ? 'dive-cover:ready' : 'DOMContentLoaded', ready, { once: true });
    // Whoever reaches for the keyboard has to see where the focus is.
    addEventListener('keydown', release, { once: true });
    timer = setTimeout(release, most);
  };

  root.addEventListener('animationend', ({ animationName }) => {
    if (animationName === 'dive-drain' || animationName === 'dive-sheet-in') set();
  });

  const crossing = ({ target }) => {
    const link = target instanceof Element && target.closest('a[href]');
    return link && (!link.target || link.target === '_self') && !link.hasAttribute('download') && origins.includes(link.origin) ? link : undefined;
  };

  // The browser paints the water below the window while the pointer is still on its way to the click.
  addEventListener('pointerover', (event) => {
    const near = root.dataset.diveCover === 'near';
    if (still.matches || (root.dataset.diveCover && !near)) return;
    if (crossing(event)) set('near');
    else if (near) set();
  });

  addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || still.matches) return;
    const link = crossing(event);
    if (!link) return;
    event.preventDefault();
    if (root.dataset.diveCover === 'out') return;
    set('out');
    timer = setTimeout(() => {
      location.assign(link.href);
      // A navigation that never happens (offline, a cancelled one) must not leave the reader under water.
      timer = setTimeout(set, 5000);
    }, FILL);
  });

  // Back to a page kept in memory: it was left full of water.
  addEventListener('pageshow', ({ persisted }) => {
    if (persisted) set();
  });

  document.addEventListener('dive-cover:hold', cover);
  const [entry] = performance.getEntriesByType('navigation');
  if (!document.hidden && entry?.type === 'navigate' && origins.includes(originOf(document.referrer))) cover();
})();
