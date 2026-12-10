---
title: Depend on Waves
description: The Gradle settings, repository, plugin and dependencies a plugin needs to build on Waves, taken from the Waves build.
sidebar:
  order: 3
---

A plugin that builds on Waves uses the Gradle convention plugin `gg.aquatic.waves.plugin` and takes each Waves module it
needs as `compileOnly`. Waves is provided at runtime by the Waves plugin, so nothing of it is packed into your jar.

:::caution[No release exists yet]
Waves builds as `0.1.0-SNAPSHOT` and has no tagged release; a release is the maintainer's step. Until one is published, build
against a copy on your machine, as described under [Build against a local copy](#build-against-a-local-copy).
:::

## Requirements

- Gradle 9.9.1 or newer, and a Java 25 toolchain. The `foojay-resolver-convention` plugin in the settings below downloads
  the toolchain when it is missing.
- A server on Minecraft 26.1 or newer with the Waves plugin installed.

## Coordinates

| | |
| --- | --- |
| Group | `gg.aquatic.waves` |
| Artifacts | the module names of the [module map](/waves/modules/), for example `gg.aquatic.waves:commands` |
| Version | `0.1.0-SNAPSHOT` today; the same version for every module |
| Gradle plugin | `gg.aquatic.waves.plugin` |
| Repository | `https://maven.pkg.github.com/Aquatic-gg/Waves` (GitHub Packages) |

## Settings

Put the version in `gradle.properties` and the repositories in `settings.gradle.kts`. The first repository serves the
Gradle plugin and the Waves artifacts.

```properties title="gradle.properties"
wavesVersion=0.1.0-SNAPSHOT
```

```kotlin title="settings.gradle.kts"
pluginManagement {
    val wavesVersion: String by settings
    repositories {
        // The name selects the credential properties GitHubPackagesUsername and GitHubPackagesPassword.
        maven("https://maven.pkg.github.com/Aquatic-gg/Waves") {
            name = "GitHubPackages"
            credentials(PasswordCredentials::class)
        }
        gradlePluginPortal()
    }
    plugins { id("gg.aquatic.waves.plugin") version wavesVersion }
}

plugins {
    id("org.gradle.toolchains.foojay-resolver-convention") version "1.0.0"
}

rootProject.name = "Hello"

dependencyResolutionManagement {
    repositories {
        maven("https://maven.pkg.github.com/Aquatic-gg/Waves") {
            name = "GitHubPackages"
            credentials(PasswordCredentials::class)
        }
        mavenCentral()
        maven("https://hub.spigotmc.org/nexus/content/repositories/snapshots/")
    }
}
```

`rootProject.name` is the default name of the plugin jar.

:::note[GitHub Packages needs a token to read]
GitHub Packages does not serve a Maven repository without credentials, even for reading. Create a token with the
`read:packages` scope and give Gradle the two properties, for example in `~/.gradle/gradle.properties` on your machine or
as `ORG_GRADLE_PROJECT_GitHubPackagesUsername` and `ORG_GRADLE_PROJECT_GitHubPackagesPassword` in CI. Never commit the
token to the repository.
:::

## Build file

The convention plugin applies Kotlin, the `bootstrap` source set and the Shadow plugin. List the modules your code uses
as `compileOnly`; add `loader` twice, once for the entrypoint and once for the bootstrap class.

```kotlin title="build.gradle.kts"
import gg.aquatic.waves.build.WavesVersions

plugins { id("gg.aquatic.waves.plugin") }
// @Serializable config classes: the compiler plugin comes with the convention's classpath and has no
// plugin-portal version there, so it is applied by id after plugins {}.
apply(plugin = "org.jetbrains.kotlin.plugin.serialization")

version = "1.0.0"

val wavesVersion: String by project

dependencies {
    // Waves is provided at runtime by the Waves plugin, never bundled.
    compileOnly("gg.aquatic.waves:core:$wavesVersion")
    compileOnly("gg.aquatic.waves:config:$wavesVersion")   // typed config files; brings kotlinx-serialization-core
    compileOnly("gg.aquatic.waves:text:$wavesVersion")     // components, templates, placeholders
    compileOnly("gg.aquatic.waves:commands:$wavesVersion") // the command DSL
    compileOnly("gg.aquatic.waves:bukkit:$wavesVersion")   // WavesPlugin and the Bukkit event bridge
    compileOnly("gg.aquatic.waves:loader:$wavesVersion")   // PluginEntrypoint
    compileOnly("org.spigotmc:spigot-api:${WavesVersions.SPIGOT_API}")

    // The bootstrap class is plain Java and sees only the loader and the platform API.
    wavesBootstrapApi("gg.aquatic.waves:loader:$wavesVersion")
    wavesBootstrapApi("org.spigotmc:spigot-api:${WavesVersions.SPIGOT_API}")
}

wavesPlugin {
    entrypoint.set("hello.HelloEntrypoint")
    jarName.set("Hello")
}
```

`WavesVersions.SPIGOT_API` is the Spigot API version Waves compiles against. Use it instead of a version of your own, so
the plugin and the framework see the same API.

### Other libraries

Waves provides Kotlin, kotlinx-coroutines, kotlinx-serialization, the YAML library of `config` and the libraries of
`storage` at runtime. A plugin that needs another library puts it on `implementation`. The loader downloads it when the
server starts, so it is not packed into your jar.

- Every package of such a library must be covered by a relocation rule; the build fails otherwise. Waves ships the shared
  list of rules, and `wavesPlugin { relocate(...) }` adds the rules for libraries of your own.
- Relocated libraries end under the shared prefix `gg.aquatic.waves.libs.`, the same one Waves itself uses.
- `kotlin-reflect` and SNAPSHOT versions of external libraries are refused by the build, and so is a `gg.aquatic.waves`
  artifact on the runtime classpath, which is why Waves stays `compileOnly`.

## plugin.yml

The main class is the plain-Java bootstrap, and the plugin depends on Waves:

```yaml title="src/main/resources/plugin.yml"
name: Hello
version: '${version}'
main: hello.HelloBootstrap
api-version: '26.1'
depend: [Waves]
```

`${version}` is filled in by the build. Do not add `libraries:`; the loader handles libraries.

## Build against a local copy

Until a release exists, publish the modules from a checkout of the Waves repository into your local Maven repository and
build your plugin against that:

```powershell
./gradlew publishToMavenLocal
```

In your plugin's `settings.gradle.kts`, use `mavenLocal()` in `pluginManagement.repositories` and
`dependencyResolutionManagement.repositories` in place of the GitHub Packages entries. No token is needed then, because
nothing is downloaded from GitHub.

## Build the jar

```powershell
./gradlew shadowJar
```

The jar is named `<jarName>-<version>.jar`, here `Hello-1.0.0.jar`. It holds the bootstrap class, your resources and a nested
implementation jar with your classes; put it next to the Waves jar in the `plugins` folder of a test server.
