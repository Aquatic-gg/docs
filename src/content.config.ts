import { defineCollection } from 'astro:content';
import { docsLoader, i18nLoader } from '@astrojs/starlight/loaders';
import { docsSchema, i18nSchema } from '@astrojs/starlight/schema';
import { z } from 'astro/zod';
import { statusOrder } from './data/status.mjs';
import { commandSchema, permissionSchema } from './data/pageTables.mjs';

// `status` is set on a plugin's index page (vocabulary in src/data/status.mjs): soon (in development, placeholder page), beta
// or available. `planned` lists what a `soon` page says is coming. `commands` and `permissions` are the rows of the tables
// of a plugin's Commands and Permissions pages (<CommandTable />, <PermissionTable />).
const extend = z.object({
  time: z.string().optional(),
  needs: z.string().optional(),
  status: z.enum(statusOrder).optional(),
  planned: z.array(z.string()).optional(),
  commands: z.array(commandSchema).optional(),
  permissions: z.array(permissionSchema).optional(),
});

export const collections = {
  docs: defineCollection({ loader: docsLoader(), schema: docsSchema({ extend }) }),
  i18n: defineCollection({ loader: i18nLoader(), schema: i18nSchema() }),
};
