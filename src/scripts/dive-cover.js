/* The water between aquatic.gg and docs.aquatic.gg (dive-cover.css draws it). The same file serves both sites: keep the two copies equal.
   It is a plain blocking script in <head>, so a page that has to start under water never shows itself first.
     data-peers  origins of the other site, separated by spaces
     data-hold   optional: the most milliseconds to stay covered while a page prepares itself; it ends the wait with
                 document.dispatchEvent(new Event('dive-cover:ready')) */
(() => {
  const root = document.documentElement;
  const { peers = '', hold = '0' } = document.currentScript.dataset;
  const origins = peers.split(' ');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const FILL = 450, DRAIN = 700;
  // dive-cover.css drains the water by itself after 1500 ms; from here on it is left to do so.
  const LATE = 1400;
  let timer = 0;

  const originOf = (url) => {
    try { return new URL(url).origin; } catch { return ''; }
  };
  const set = (state) => {
    clearTimeout(timer);
    if (state) root.dataset.diveCover = state;
    else delete root.dataset.diveCover;
  };

  const arrive = () => {
    const [entry] = performance.getEntriesByType('navigation');
    if (still.matches || document.hidden || entry?.type !== 'navigate' || !origins.includes(originOf(document.referrer))) return;
    const start = performance.now();
    set('hold');

    const drain = () => {
      if (root.dataset.diveCover !== 'hold') return;
      if (performance.now() - start < LATE) set('in');
      timer = setTimeout(set, DRAIN + 1000);
    };
    // Two frames: the covered page is on the screen before the water moves.
    const release = () => requestAnimationFrame(() => requestAnimationFrame(drain));

    document.addEventListener('DOMContentLoaded', () => {
      if (!Number(hold)) return release();
      document.addEventListener('dive-cover:ready', release, { once: true });
      setTimeout(release, Math.min(Number(hold), LATE) - (performance.now() - start));
    }, { once: true });
  };

  root.addEventListener('animationend', ({ animationName }) => {
    if (animationName === 'dive-drain' || animationName === 'dive-sheet-in') set();
  });

  addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || still.matches) return;
    const link = event.target instanceof Element && event.target.closest('a[href]');
    if (!link || (link.target && link.target !== '_self') || link.hasAttribute('download') || !origins.includes(link.origin)) return;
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

  arrive();
})();
