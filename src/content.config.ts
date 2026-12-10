import { defineCollection } from 'astro:content';
import { docsLoader, i18nLoader } from '@astrojs/starlight/loaders';
import { docsSchema, i18nSchema } from '@astrojs/starlight/schema';
import { z } from 'astro/zod';
import { statusOrder } from './data/status.mjs';

// `status` is set on a plugin's index page (vocabulary in src/data/status.mjs): soon (in development, placeholder page), beta
// or available. `planned` lists what a `soon` page says is coming.
const extend = z.object({
  time: z.string().optional(),
  needs: z.string().optional(),
  status: z.enum(statusOrder).optional(),
  planned: z.array(z.string()).optional(),
});

export const collections = {
  docs: defineCollection({ loader: docsLoader(), schema: docsSchema({ extend }) }),
  i18n: defineCollection({ loader: i18nLoader(), schema: i18nSchema() }),
};
