---
title: Updating
description: How to replace a Waves or plugin jar, what stays on disk and which stored files are migrated.
sidebar:
  order: 5
---

## Steps

1. Stop the server.
2. Back up `plugins/Waves` and the folder of each plugin you update. The database `waves.db` and your settings are in there.
3. Replace the old jar in `plugins` with the new one. Do not keep both.
4. Start the server and read the [first start](/getting-started/first-start/) lines again.

Do not use `/reload` to apply an update. Restart instead (see [Requirements](/getting-started/requirements/)).

:::note[Compatibility between versions]
Which plugin version needs which Waves version is not documented yet, because Waves has no release. Update Waves and the plugins together and read the notes of each release when they exist.
:::

## What happens to libraries

Each jar carries the list of libraries it needs with their checksums. After an update, the new libraries are downloaded on the next start, so that start needs internet access like the first one. Libraries that no running server has used for 30 days are deleted from the cache and downloaded again when a plugin needs them. The number of days is `remove-unused-after-days` in `plugins/Waves/loader.yml`; `0` keeps every entry.

## What happens to your settings

Waves does not rewrite `loader.yml` when it adds a key, and a key missing from `config.yml` uses its default. New options therefore may not appear in your old files. To see them, rename the file, start the server once and compare it with the file Waves created.

## What happens to stored data

Waves runs the database migrations of its storage module on start. One migration is documented today: a `storage.yml` from the first storage release (no `config-version`, or `config-version: 1`) is converted to version 2 on load, its comments stay, and the original is kept next to it as `storage.yml.v1-<yyyyMMdd-HHmmss>.bak`. A value that cannot be converted fails the migration, names the entry and leaves the file untouched.

:::caution[Downgrading]
Going back to an older jar after a newer one has migrated data is not a documented path. Restore the backup from step 2 together with the old jar.
:::
