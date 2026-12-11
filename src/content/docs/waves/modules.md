---
title: Module map
description: The general-purpose modules of Waves with a one-line purpose and a status, grouped by area.
sidebar:
  order: 2
---

Waves is a multi-module Gradle build under the group `gg.aquatic.waves`. This page lists the modules a plugin typically builds on; more exist in the repository. A plugin depends on
the modules it needs, so its compile classpath stays small. The server provides them at runtime through the Waves plugin.

:::caution[Nothing is released yet]
The build is `0.1.0-SNAPSHOT`. The status below says what each module becomes once Waves is released, not what you can
download today. See [Depend on Waves](/waves/depend-on-waves/) for building against a local copy.
:::

## Statuses

| Status | Meaning |
| --- | --- |
| Library | Published as `gg.aquatic.waves:<module>`. Your plugin takes it as `compileOnly`, because Waves provides it at runtime. |
| Test library | Published the same way, for the tests and smoke checks of a plugin repository. |
| Plugin jar | The Waves plugin itself. A plugin lists Waves in `depend` and does not compile against this module. |
| Bundled | Part of the Waves jar and not a dependency. |
| Internal | Fixtures and checks of the Waves repository. Never shipped or published. |

Every library module has a page tree in the [API reference](/api/) once its release is published.

The module name is the Gradle artifact id. A few modules sit in a folder that groups them, for example `player-values` in
`living/values`; the artifact id stays the module name.

## Foundation

| Module | Purpose | Status |
| --- | --- | --- |
| `core` | Module lifecycle, services shared between modules, keyed extension points (codexes), the logger facade, dispatcher contracts, the tick scheduler, the event bus and allocation-light collections for hot paths. | Library |
| `config` | Typed YAML config files: one report of every error with file, line and key path, bundled defaults, atomic reload and versioned migrations with backups. | Library |
| `storage` | SQL storage: SQLite by default, MySQL, MariaDB or PostgreSQL by config, per-module migrations and the player data lifecycle. | Library |
| `loader` | The runtime library loader and the plain-Java plugin bootstrap that downloads, verifies and relocates libraries. | Library |
| `http` | An embedded HTTP server for metrics or webhooks. Off by default and bound to loopback. | Library |

## Platform

| Module | Purpose | Status |
| --- | --- | --- |
| `platform-api` | The Bukkit-free platform contract: platform detection, the Minecraft version gate and the audience contracts for text delivery. | Library |
| `platform-spigot` | The Spigot adapter and dispatchers (main thread), plus the entity and region dispatcher helpers used on every platform. | Library |
| `platform-paper` | The Paper and Folia adapter and dispatchers. The only module that reads Paper's native Adventure text. | Library |
| `nms-api` | Typed outgoing packets and the `PacketSender` service. | Library |
| `nms-v26_1` | The NMS provider for Minecraft 26.1 to 26.3.x: packet conversion and the Netty interceptor. | Bundled |
| `bukkit` | What a plugin extends and uses over the API Spigot and Paper share: the `WavesPlugin` base class, the Bukkit event bridge and config serializers for Bukkit types. | Library |
| `plugin` | The Waves plugin jar and its entrypoint: startup checks, the packet runtime, audiences and the command registrar. | Plugin jar |

## Text, messages and input

| Module | Purpose | Status |
| --- | --- | --- |
| `text` | Waves' own immutable text components, its parser for MiniMessage syntax, templates rendered per viewer and placeholders. | Library |
| `messages` | Player-facing messages by key, with locale files and a per-key fallback. | Library |
| `commands` | The command DSL: literals and typed arguments compiled once into Brigadier nodes, a permission on every node, cooldowns and usage from the tree. | Library |
| `input` | Player prompts in chat, on a sign, in an anvil or on the hotbar, awaited as one result. | Library |

## Items, actions and world objects

| Module | Purpose | Status |
| --- | --- | --- |
| `items` | Items from config: immutable definitions compiled into items with a stable identity, and item providers. | Library |
| `actions` | Actions and conditions from config, compiled once and run on the dispatcher each needs. | Library |
| `entities` | Packet entities: client-side entities in groups, with per-viewer state and view conditions. | Library |
| `holograms` | Holograms on packet entities: text, item, block and animated lines, audiences, view conditions and click actions. | Library |
| `menus` | Packet menus: windows only the client knows, with per-viewer diffs, click routing and paging. | Library |
| `scoreboards` | Per-viewer sidebars, tab list header and footer and teams over packets, without a server scoreboard. | Library |
| `interactables` | Click actions on placed real blocks, with view conditions and per-player cooldowns. | Library |

## Economy and content

| Module | Purpose | Status |
| --- | --- | --- |
| `currencies` | Virtual and physical currencies with exact amounts, formats and transactions. | Library |
| `usages` | Cooldown, limit and once gates, per player or global, claimed all or nothing. | Library |
| `variables` | Named number, text and boolean variables, global or per player. | Library |
| `loot` | Immutable loot tables compiled from config, rolled without allocating. | Library |

## Testing and build

| Module | Purpose | Status |
| --- | --- | --- |
| `testkit` | Test helpers: fake modules, recording loggers, jar inspection, speed and allocation checks. | Test library |
| `smoke` | The server smoke-test harness that starts real servers with Waves and reads the in-game results. | Test library |
| `smoke-check` | The in-server check API that the harness runs. Bundled in the Waves jar; a plugin takes it as `compileOnly`. | Test library |
| `test-plugin` | A dependant plugin used as evidence for the loader and the relocation, with in-game demos. | Internal |
| `test-foreign-plugin` | A plain-Java plugin that ships its own Kotlin, to prove it does not clash with Waves. | Internal |
| `publish-check` | A sample plugin repository built from the published artifacts by an integration test. | Internal |
