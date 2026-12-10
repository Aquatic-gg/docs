import { getCollection } from 'astro:content';
import { plugins } from './plugins.mjs';
import { statusOrder } from './status.mjs';

export type Status = (typeof statusOrder)[number];

// Built once per build; in dev the frontmatter is re-read so an edited status shows without a restart.
let cached: Promise<Map<string, Status>> | undefined;

/** The status of every plugin in src/data/plugins.mjs, read from `status` in the frontmatter of its index page. */
export function pluginStatuses(): Promise<Map<string, Status>> {
  if (!import.meta.env.PROD) return read();
  return (cached ??= read());
}

async function read(): Promise<Map<string, Status>> {
  const docs = await getCollection('docs');
  const byId = new Map(docs.map((doc) => [doc.id, doc.data.status]));
  return new Map(
    plugins.map((plugin): [string, Status] => {
      const status = byId.get(`plugins/${plugin.slug}`) ?? byId.get(`plugins/${plugin.slug}/index`);
      if (!status || !statusOrder.includes(status)) {
        throw new Error(`plugins/${plugin.slug}/index.md needs \`status: ${statusOrder.join(' | ')}\` in its frontmatter`);
      }
      return [plugin.slug, status];
    }),
  );
}
