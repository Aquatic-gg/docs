---
title: First start
description: What Waves prints on its first start, which files it creates and how to tell that it works.
sidebar:
  order: 3
---

The first start is slower than later ones because Waves downloads its libraries. Watch the console.

## What the console shows

Waves logs these lines, in this order, when everything works. The version numbers and counts differ on your server.

1. `Libraries ready: <n> libraries, <m> cached, <k> downloaded, ...` after the libraries were fetched and checked. On later starts `<k>` is 0 and everything is cached.
2. `Created config.yml from the bundled default`, only when the file did not exist.
3. `Waves <version> on <Spigot|Paper|Folia> (Minecraft <version>, server <name> <version>)` and `Packets: NMS provider <id> for Minecraft <version>`.
4. `Waves enabled`.

The SQLite driver is handled on its own. If the server ships it, Waves logs `org.sqlite.JDBC: using the driver of the server`. If not, it downloads one and logs `org.sqlite.JDBC: the server has none, using org.xerial:sqlite-jdbc:<version> from the Waves loader (isolated)`. Both are normal.

The JDK may print a `restricted method` warning about loading the SQLite native library. That is from Java, not a Waves fault.

## Files Waves creates

All of them are in `plugins/Waves`.

| Path | What it is |
| --- | --- |
| `config.yml` | Version check, time zone and a few shared switches |
| `loader.yml` | Mirrors, download timeout and cache pruning |
| `storage.yml` | The database, SQLite by default |
| `waves.db` | The SQLite database file, with the default `storage.yml` |
| `libraries/` | The downloaded and relocated libraries |
| `lang/en.yml` | Waves' own messages in English, installed from the jar when missing |

Other Waves modules read their own files from the same folder, such as `currencies.yml`, `deliveries.yml` or `boosters.yml`. Those files and their options are described with the feature that uses them.

## Check that it works

Look for `Waves enabled` in the console, then run `/plugins` and check that Waves and your plugin are both listed in green.

If the plugin is red, or Waves logged a `SEVERE` line, go to [Troubleshooting](/getting-started/troubleshooting/).
