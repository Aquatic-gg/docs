---
title: Requirements
description: The Minecraft version, Java version and server software that Waves and the Aquatic plugins need.
sidebar:
  order: 1
---

Check these before you install anything. Waves checks the Minecraft version itself on every start; it does not check the rest for you.

| Requirement | Value | Source of the value |
| --- | --- | --- |
| Minecraft | 26.1 up to 26.3.x | Waves refuses an older version and, by default, a newer one |
| Java | 25 | Waves is built with a Java 25 toolchain |
| Server software | Spigot, Paper or Folia | Waves picks the platform itself on start |
| Network | Needed on the first start only | Waves downloads its libraries once, then uses its cache |
| Disk | A writable `plugins/Waves` folder | Holds the settings, the database and the library cache |

## Minecraft version

Waves is tested on Minecraft 26.1 up to 26.3.x. Its `plugin.yml` declares `api-version: '26.1'`, so a server on Minecraft 1.21.x or older refuses the jar before any Waves code runs.

A newer version than the tested range, or one Waves cannot read, stops Waves on start unless you allow it. See [Troubleshooting](/getting-started/troubleshooting/#wrong-minecraft-version) for the setting and its risk.

## Java

Waves and the plugins on it are compiled for Java 25, so run the server on Java 25. Waves does not test the Java version on start; on a server with an older Java the failure comes from the server software and its wording depends on it. Check with:

```sh
java -version
```

## Server software

Spigot, Paper and Folia are supported. Waves detects which one it runs on and logs it on start. No Paper-only class is loaded on Spigot.

:::caution[Not supported]
`/reload` and plugin reloaders disable and enable plugins in place and leave their state undefined. Restart the server instead; nothing in Waves is checked against a reload.
:::

## Optional plugins

Waves works without them and uses them when they are present. It loads after these when installed: PlaceholderAPI, Vault, VaultUnlocked, LuckPerms, Essentials, floodgate, MiniPlaceholders and several item, model and anticheat plugins listed as `softdepend` in its `plugin.yml`.
