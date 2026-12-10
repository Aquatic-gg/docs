---
title: Write a first plugin
description: Build a small plugin on Waves from an empty folder, with a command, a config file and a reload.
sidebar:
  order: 4
---

This walkthrough builds `Hello`, a plugin with the command `/hello` that greets the sender with a text from its config
file, and `/hello reload` that reads the file again. It uses four Waves modules: `bukkit`, `commands`, `config` and `text`.

:::caution[Waves has no release yet]
Build against a local copy of Waves until the first release; the [previous page](/waves/depend-on-waves/#build-against-a-local-copy)
shows how. Every call below was checked against the source of Waves.
:::

## 1. The project

Create the `settings.gradle.kts`, `gradle.properties` and `build.gradle.kts` from [Depend on Waves](/waves/depend-on-waves/),
with the entrypoint `hello.HelloEntrypoint`. The sources are laid out like this:

```text
Hello/
├── settings.gradle.kts
├── gradle.properties
├── build.gradle.kts
└── src/
    ├── bootstrap/java/hello/HelloBootstrap.java
    └── main/
        ├── kotlin/hello/
        │   ├── HelloEntrypoint.kt
        │   ├── HelloModule.kt
        │   └── Settings.kt
        └── resources/
            ├── plugin.yml
            └── config.yml
```

## 2. The bootstrap and plugin.yml

The class Bukkit loads is plain Java. It only forwards the lifecycle to Waves' loader, which then builds your Kotlin classes:

```java title="src/bootstrap/java/hello/HelloBootstrap.java"
package hello;

import gg.aquatic.waves.loader.PluginBootstrap;

public final class HelloBootstrap extends PluginBootstrap {
}
```

```yaml title="src/main/resources/plugin.yml"
name: Hello
version: '${version}'
main: hello.HelloBootstrap
api-version: '26.1'
depend: [Waves]
```

## 3. The entrypoint

The entrypoint extends `WavesPlugin` and lists the modules of the plugin. It needs a public constructor that takes the
`JavaPlugin`.

```kotlin title="src/main/kotlin/hello/HelloEntrypoint.kt"
package hello

import gg.aquatic.waves.bukkit.WavesPlugin
import gg.aquatic.waves.core.module.WavesModule
import org.bukkit.plugin.java.JavaPlugin

class HelloEntrypoint(plugin: JavaPlugin) : WavesPlugin(plugin) {
    override fun modules(): List<WavesModule> = listOf(HelloModule())
}
```

A module is one unit of the plugin's lifecycle: Waves enables it with the others, and everything it registers (commands,
listeners) is removed when it stops.

## 4. The config

A config file is a `@Serializable` class with defaults. The default is also the documentation of the file: a key that is
missing reads as its default.

```kotlin title="src/main/kotlin/hello/Settings.kt"
package hello

import kotlinx.serialization.Serializable

@Serializable
data class Settings(val greeting: String = "Hello, welcome to the server!")
```

```yaml title="src/main/resources/config.yml"
greeting: "Hello, welcome to the server!"
```

When `plugins/Hello/config.yml` does not exist, Waves creates it from the bundled `config.yml` of the same name.

## 5. The module with a command

The module loads the config once and registers the command. `reloadable` returns a `ReloadableConfig`: `current` is the
active value, and `reload()` swaps it only when the file loads. A file with errors keeps the previous value, and the
report of every error goes to the console.

```kotlin title="src/main/kotlin/hello/HelloModule.kt"
package hello

import gg.aquatic.waves.bukkit.plugin
import gg.aquatic.waves.commands.PermissionDefault
import gg.aquatic.waves.commands.command
import gg.aquatic.waves.config.BundledResources
import gg.aquatic.waves.config.ConfigFiles
import gg.aquatic.waves.config.ConfigResult
import gg.aquatic.waves.core.module.ModuleContext
import gg.aquatic.waves.core.module.ModuleId
import gg.aquatic.waves.core.module.WavesModule
import gg.aquatic.waves.text.component.Component

class HelloModule : WavesModule {
    override val id = ModuleId("hello:core")

    override suspend fun enable(context: ModuleContext) {
        val files = ConfigFiles(
            context.plugin().dataFolder.toPath(),
            BundledResources.of(javaClass.classLoader),
            context.logger,
        )
        val settings = files.reloadable<Settings>("config.yml")

        context.command("hello") {
            description("Greets the sender")
            permission("hello.use", PermissionDefault.TRUE)
            executes { reply(Component.text(settings.current.greeting)) }

            literal("reload") {
                permission("hello.reload", PermissionDefault.OP)
                executes {
                    when (settings.reload()) {
                        is ConfigResult.Loaded -> reply(Component.text("Config reloaded."))
                        is ConfigResult.Failed -> reply(Component.text("config.yml has errors, see the console."))
                    }
                }
            }
        }
    }
}
```

A few things Waves does for you here:

- **A permission on every node.** `/hello` is open to everyone and `/hello reload` to operators. A literal without a
  permission of its own gets its parent's permission plus its own name, and the root gets one derived from the plugin and
  the command, for operators by default. A sender without the permission does not see the node at all.
- **Typed output.** `reply` takes Waves' own `Component`, not an Adventure type, so the same code runs on Spigot and Paper.
  The messages here are written in the code only to keep the example short; a real plugin keeps player-facing text in
  locale files through the `messages` module.
- **Off the server thread.** Command executors and the config load run on Waves' async dispatcher. A command that has to
  touch a player or the world hops to that player's or location's dispatcher first, never calling the Bukkit scheduler.

## 6. Build and run

```powershell
./gradlew shadowJar
```

Copy `build/libs/Hello-1.0.0.jar` next to the Waves jar in the `plugins` folder of a Minecraft 26.1 or newer Spigot or
Paper server and start it. `/hello` prints the greeting. Edit `plugins/Hello/config.yml`, run `/hello reload`, and the
next `/hello` prints the new text.

:::caution[Restart instead of /reload]
Bukkit's `/reload` and plugin reloaders disable and enable plugins in place and leave their state undefined. Waves does
not support them. Use `/hello reload` for config, and restart the server for a new jar.
:::

## Where to go next

- Add another module from the [module map](/waves/modules/). Each takes one `compileOnly` line, and the module's own
  README in the Waves repository holds its quick start and its threading contract.
- Listen to a Bukkit event: `context.listen<PlayerJoinEvent> { event -> ... }` from the `bukkit` module, inside `enable`.
