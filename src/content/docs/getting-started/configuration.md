---
title: Configuration and permissions
description: Where the Waves settings live, how a change takes effect, the Waves commands and the permissions they use.
sidebar:
  order: 4
---

## Where the files live

Waves keeps its files in `plugins/Waves`. Every other Aquatic plugin keeps its own files in its own folder under `plugins`. Waves writes the default of a file on the first start, with comments that explain every key. Edit it with any text editor.

## How a change takes effect

Restart the server after every change.

- `config.yml`, `loader.yml` and `storage.yml` are read at start.
- Waves has no command that reloads its files, and `/reload` is not supported (see [Requirements](/getting-started/requirements/)).

:::caution[Planned]
Reloading a single file without a restart is not offered by Waves today. This page will describe it when a command exists.
:::

A mistake in `config.yml` does not stop the server. An unknown key only logs a warning. A wrong value, invalid UTF-8, a duplicate key or an anchor or alias is an error: Waves logs it with the file, line and key, and the whole file falls back to its defaults, so a setting you changed elsewhere in the file, such as `allow-untested-version`, is back at its default too. A broken `storage.yml` stops only the storage module, not the server.

## The settings a server owner usually changes

```yaml title="plugins/Waves/config.yml"
allow-untested-version: false
time-zone: system
blocks:
  commands: false
```

| Key | Default | Meaning |
| --- | --- | --- |
| `allow-untested-version` | `false` | Start on a Minecraft version newer than the tested range. Older than 26.1 is never allowed. |
| `time-zone` | `system` | Zone for periods, schedules and date placeholders. `system` is the server's zone; a name such as `Europe/Prague` works too. |
| `blocks.commands` | `false` | Register `/block`, `/unblock` and `/block list` for players. Leave it off if another plugin owns those commands. |

The database and the library loader have their own files, `storage.yml` and `loader.yml`; see [Troubleshooting](/getting-started/troubleshooting/) for the loader keys and [Updating](/getting-started/updating/) for what happens to stored data.

## Language

Messages come from `plugins/Waves/lang/en.yml`. Edit the texts there, or add another file such as `cs.yml` or `de_de.yml`; a key a file leaves out falls back to the English file. Players choose their own language with `/waves language <locale>` and go back to their client's language with `/waves language clear`.

## Commands and permissions

| Command | Permission | Purpose |
| --- | --- | --- |
| `/waves` | `waves.command.waves` | The root command. Everyone has it by default. |
| `/waves language` | `waves.command.language` | Choose a language or clear the choice. Everyone has it by default. |
| `/waves storage` | `waves.command.storage` | The storage subtree. Nobody has it by default. |
| `/waves storage repair <module>` | `waves.command.storage.repair` | Start a repair of a storage module that failed. Nobody has it by default. |
| `/waves storage repair <module> confirm` | `waves.command.storage.repair.confirm` | Confirm that repair. Nobody has it by default. |
| `/block`, `/unblock` | `waves.command.block` | Only when `blocks.commands` is `true`. Everyone has it by default. |
| none | `waves.stats.boards.hidden` | Keeps a player off every ranked board. Nobody has it by default. |

"Nobody has it by default" means only an explicit grant counts; operator status does not give the permission. Use your permissions plugin, for example LuckPerms, to grant it to players. The server console can always run the `/waves storage` commands.

Other Waves features bring their own commands and permissions, which are documented with the feature.
