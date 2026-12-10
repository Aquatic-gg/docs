import { getCollection } from 'astro:content';
import { plugins } from './plugins.mjs';
import { statusOrder } from './status.mjs';

export type Status = (typeof statusOrder)[number];

let cached: Promise<Map<string, Status>> | undefined;

/** The status of every plugin in src/data/plugins.mjs, read from `status` in the frontmatter of its index page. */
export function pluginStatuses(): Promise<Map<string, Status>> {
  return (cached ??= getCollection('docs').then((docs) => {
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
  }));
}
