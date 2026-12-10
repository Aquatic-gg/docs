// The status vocabulary of a plugin: one word, three values, shown as a chip in the switcher, the landing grid and on
// the plugin page. The value is `status` in the frontmatter of the plugin's index page (the schema in
// src/content.config.ts accepts only these).
//   available  released; the pages document the current version
//   beta       released for testing; pages exist, options may still change
//   soon       in development; the page is a designed placeholder and stays out of search engines
export const statusOrder = /** @type {const} */ (['available', 'beta', 'soon']);

export const statusInfo = {
  available: { label: 'Available', text: 'Released. These pages document the current version.' },
  beta: { label: 'Beta', text: 'In beta: usable, but options and behaviour may still change.' },
  soon: { label: 'Soon', text: 'In development. The documentation appears here when the plugin is released.' },
};

// A plugin whose documentation is not written yet is kept out of search engines and the sitemap.
export const isNoindexStatus = (status) => status === 'soon';
