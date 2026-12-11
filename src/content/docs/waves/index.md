---
title: Waves
description: What the Waves framework is, the design rules every Aquatic plugin follows, and where to start when you build on it.
sidebar:
  label: Overview
  order: 1
---

Waves is the framework the Aquatic plugins are built on. It holds the logic every plugin shares, such as menus, holograms,
currencies, commands, events, registries, messages, packets and storage, so a plugin contains only what is
specific to it. Waves itself is a plugin: a server installs one Waves jar, and every Aquatic plugin lists it as a dependency.

As a developer you use Waves in the same way: your plugin asks a Waves module for each job and never re-implements it.

:::caution[Waves has no release yet]
The repository builds version `0.1.0-SNAPSHOT` and no release has been published. Everything on these pages was checked
against the source of Waves. Where a step differs until the first release, the page says so.
:::

## Where to start

| Page | What it answers |
| --- | --- |
| [Module map](/waves/modules/) | Which modules exist, what each is for, and whether you depend on it, or it ships inside Waves. |
| [Depend on Waves](/waves/depend-on-waves/) | The Gradle settings, repository and dependencies of a plugin that builds on Waves. |
| [Write a first plugin](/waves/first-plugin/) | A small plugin with a command, a config file and a reload, from an empty folder. |

Server owners do not need these pages; the [installation steps](/getting-started/installation/) cover running a plugin.

## Design rules

These rules bind Waves and every plugin built on it. They explain why the build and the API look the way they do.

| Rule | What it means for your plugin |
| --- | --- |
| **Waves is the framework.** | A plugin uses the Waves module for a job (menus, holograms, currencies, commands, events, messages, packets, storage) and does not bring its own. A missing capability is added to Waves first. |
| **Spigot, Paper and Folia.** | The same jar runs on all of them. No Paper-only API is used outside Waves' Paper adapter; you reach everything platform specific through Waves. |
| **Waves' own text model.** | Text, titles, boss bars, menus, holograms and scoreboards use Waves' own immutable components (module `text`), never Adventure or the Paper API in a signature. Waves parses MiniMessage syntax with its own parser, so no Adventure or MiniMessage library is loaded at runtime. Paper's native Adventure is read only inside the Paper adapter. |
| **Minecraft 26.1 and newer, Java 25.** | Waves targets Minecraft 26.1 and newer, on the unobfuscated server that Spigot and Paper both run; its NMS provider covers 26.1 to 26.3.x today. The build uses a Java 25 toolchain. |
| **No Kotlin in your jar.** | Kotlin and every other library are never packed into a plugin jar and never listed under `libraries:` in `plugin.yml`. Waves' runtime loader downloads them, verifies their SHA-256, relocates them under `gg.aquatic.waves.libs.*` and loads them, so your Kotlin cannot clash with another plugin's. |
| **Folia-safe threads, async IO.** | Bukkit state is touched only through Waves' dispatchers (global, location and entity), which map to Folia's region and entity schedulers on Paper and to the main thread on Spigot. Plugin code never calls `Bukkit.getScheduler()`, and IO runs off the server threads. |
| **Packets only through Waves.** | Packets and NMS stay behind Waves' packet API; a plugin never touches NMS directly. |
| **Compatibility is a contract.** | Once released, config files, stored data and the public API of Waves migrate or stay compatible, and a breaking change is named. |
| **Input is untrusted.** | Player input, packets and config are validated. Every command node carries a permission, and arguments are typed and bounded. |
| **Hot paths are cheap.** | Code that runs every tick avoids allocation and reflection and is measured; many systems share one server tick. |
