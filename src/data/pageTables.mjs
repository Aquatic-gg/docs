import { z } from 'astro/zod';

// Rows of the commands and permissions tables, written in the frontmatter of a plugin page (`commands:` and
// `permissions:`) and rendered by <CommandTable /> and <PermissionTable /> (src/components). Shared by the content schema
// (src/content.config.ts) so a malformed row fails the build.
export const commandSchema = z.object({
  command: z.string().min(1),
  aliases: z.array(z.string().min(1)).optional(),
  arguments: z.string().optional(),
  permission: z.string().optional(),
  description: z.string().min(1),
});

// Who has the permission without being given it.
export const permissionDefaults = { everyone: 'Everyone', op: 'Operators', nobody: 'No one' };

export const permissionSchema = z.object({
  node: z.string().min(1),
  default: z.enum(/** @type {['everyone', 'op', 'nobody']} */ (Object.keys(permissionDefaults))).default('op'),
  description: z.string().min(1),
});
