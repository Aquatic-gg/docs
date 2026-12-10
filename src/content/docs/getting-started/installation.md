---
title: Installation
description: Install Waves and an Aquatic plugin on a Spigot, Paper or Folia server, in the right order.
sidebar:
  order: 2
---

Install Waves first. Every Aquatic plugin lists it as a required dependency (`depend: [Waves]`) and is disabled when it is missing.

:::caution[Planned: where to download]
Waves is still in development and has no published release. This site does not yet link a download, and the file name below follows the repository's build (`Waves-<version>.jar`). A download page will be linked here when the first release exists.
:::

## Steps

1. Check the [requirements](/getting-started/requirements/).
2. Stop the server.
3. Copy the Waves jar into the `plugins` folder.
4. Copy the jar of the plugin you want into the same folder. Plugin-specific steps are in that plugin's section.
5. Start the server with internet access. Waves downloads its libraries on this first start.
6. Read the [first start](/getting-started/first-start/) page to confirm it worked.

```text title="Folder layout before the first start"
server/
└── plugins/
    ├── Waves-<version>.jar
    └── <Plugin>-<version>.jar
```

## What is not in the jar

Aquatic jars never contain Kotlin or any other library, and `plugin.yml` never lists `libraries:`. On start Waves downloads what it needs, checks every file against a SHA-256 recorded in the jar, relocates the libraries under `gg.aquatic.waves.libs.*` and loads them. A repository can make a start fail, but it cannot change what is loaded.

The result is that Aquatic plugins do not clash with another plugin that ships its own Kotlin, and you never install Kotlin yourself.

## Servers without internet

The libraries are cached in `plugins/Waves/libraries` and reused on every later start without network access. A server that must start offline needs one online start first, or a copy of that folder. See [Troubleshooting](/getting-started/troubleshooting/#library-download-failed-or-offline-server).

## Several servers on one machine

If servers share one `libraries` folder, Waves marks which entries a running server uses and never deletes those, so one server does not remove another server's libraries.
