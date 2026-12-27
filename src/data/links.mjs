// Outbound links shared by the header, the footer, the landing page and the plugin status line.
export const website = 'https://aquatic.gg/';
export const discord = 'https://discord.aquatic.gg';
export const githubDocs = 'https://github.com/Aquatic-gg/Docs';

// Where the water transition runs from and to (src/scripts/dive-cover.js): the website, and the website in development.
export const websiteOrigins = ['https://aquatic.gg', 'http://localhost:4321'];

// A GitHub issue prefilled with the address of the page it is about (the per-page feedback link of every content page).
export const feedbackUrl = (page) => {
  const url = new URL(`${githubDocs}/issues/new`);
  url.searchParams.set('title', `Docs feedback: ${new URL(page).pathname}`);
  url.searchParams.set('body', `Page: ${page}\n\nWhat is wrong or missing?\n`);
  return url.href;
};
