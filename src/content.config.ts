import { defineCollection } from 'astro:content';
import { docsLoader, i18nLoader } from '@astrojs/starlight/loaders';
import { docsSchema, i18nSchema } from '@astrojs/starlight/schema';
import { z } from 'astro/zod';

// `status` is set on a plugin's index page: planned (designed, not started), soon (in development), available (released).
const extend = z.object({
  time: z.string().optional(),
  needs: z.string().optional(),
  status: z.enum(['planned', 'soon', 'available']).optional(),
});

export const collections = {
  docs: defineCollection({ loader: docsLoader(), schema: docsSchema({ extend }) }),
  i18n: defineCollection({ loader: i18nLoader(), schema: i18nSchema() }),
};
