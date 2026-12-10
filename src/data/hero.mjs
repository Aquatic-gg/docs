// The picture on the right of the landing hero. It ships as a still: six plugin icons in a pixel frame. When the
// crate-opening video exists, set `heroVideo` and the same frame plays it instead; nothing else changes.
//
//   export const heroVideo = { src: '/media/crate-opening.mp4', poster: '/media/crate-opening.png', label: 'A crate opening in game' };
//
// The video is muted, loops, and starts only when it is on screen and the visitor has not asked for reduced motion.

/** @type {{ src: string; poster: string; label: string } | null} */
export const heroVideo = null;

/** Plugin folders of the still, in reading order (three per row). */
export const heroPlugins = ['crates', 'holograms', 'menus', 'weather', 'cinematics', 'gliders'];
