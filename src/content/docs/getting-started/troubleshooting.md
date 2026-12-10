---
title: Troubleshooting
description: Fix a failed first start of Waves, covering wrong Java, missing Waves, failed library download, offline server and unsupported Minecraft version.
sidebar:
  order: 6
---

Nothing in these cases stops the server. Waves or the plugin that failed is disabled, the reason is logged once as `SEVERE`, and the rest keeps running. Read the first `SEVERE` line in the log: later lines only repeat it.

| You see | Go to |
| --- | --- |
| The plugin or Waves does not load and the log names Java | [Java version](#java-version) |
| `Waves libraries unavailable: Waves is not installed` | [Waves missing](#waves-missing) |
| `Waves libraries unavailable: ...` with another reason | [Waves failed to start](#waves-failed-to-start) |
| `downloading ... failed`, `took longer than` or `cannot load library` | [Library download failed or offline server](#library-download-failed-or-offline-server) |
| `Unsupported API version 26.1`, `Minecraft ... is not supported`, `... is newer than the versions Waves is tested on` or `... could not be read as a Minecraft version` | [Wrong Minecraft version](#wrong-minecraft-version) |

## Java version

Waves is built for Java 25. Run `java -version` in the shell that starts the server. If it prints an older version, start the server with a Java 25 runtime. Waves does not check this itself, and the message of an older Java comes from the server software, so it is not documented here.

## Waves missing

The plugin is not enabled. Depending on the server software, the log names Waves as a missing dependency, or the plugin logs `Waves libraries unavailable: Waves is not installed; put the Waves jar into plugins/ and keep 'depend: [Waves]' in plugin.yml`.

1. Check that the Waves jar is in `plugins`, not in a subfolder.
2. Check that it is the only Waves jar.
3. Start the server again.

## Waves failed to start

When Waves itself fails to load or enable, every plugin that needs it logs `Waves libraries unavailable: <reason>` or `Waves libraries unavailable: Waves is not running`. The reason is Waves' own first `SEVERE` line, higher up in the log; fix that one. The causes Waves reports on load are a refused Minecraft version, a library that cannot be downloaded or verified, and a server that lacks a member Waves needs for its Minecraft version.

## Library download failed or offline server

On every start Waves needs each library once, from `plugins/Waves/libraries` or from the network. A failure is logged with the library, the repositories that were tried and, for a checksum mismatch, the expected and the actual SHA-256. Waves never loads a file it could not verify.

Typical lines:

- `downloading <library> failed: ...`
- `downloading <library> took longer than ...`
- `cannot load library <library>: no repository delivered a file ...`

What to do:

1. **Check the network.** Maven Central is the default repository. The server needs https access to it, or to a mirror you list.
2. **Raise the timeout.** `download-timeout-seconds` in `loader.yml` is 60 by default and accepts 5 to 300. A whole start gives up after five times that.
3. **Use a mirror.** List at most 8 https URLs without credentials; they are tried first:

```yaml title="plugins/Waves/loader.yml"
repositories:
  - https://maven.example.org/releases/
download-timeout-seconds: 60
remove-unused-after-days: 30
```

4. **Remove a bad mirror.** A mirror that serves a file with a different checksum is logged as a warning and Waves tries the next repository, Maven Central included. The start fails only when no repository delivers a file that matches; a bad mirror can never change what is loaded.

### Starting without internet

After one successful start the cache holds everything and a start needs no network. To prepare an offline server, start it once online, or copy `plugins/Waves/libraries` from a server on the same versions.

Libraries unused for `remove-unused-after-days` (30 by default) are deleted on start. Entries the starting server needs are kept. Setting `remove-unused-after-days: 0` keeps every entry, which matters when several servers share one `libraries` folder and one of them stays stopped for longer than that.

## Wrong Minecraft version

Waves supports Minecraft 26.1 up to 26.3.x.

| Server version | What happens |
| --- | --- |
| 1.21.x or older | The server refuses the jar before Waves runs: `Unsupported API version 26.1`. Dependent plugins are not enabled either. Waves also checks the version itself (`Minecraft <version> is not supported: Waves needs Minecraft 26.1 - 26.3.x; update the server`), and no setting changes that. Update the server. |
| Newer than 26.3.x, or unreadable | Waves refuses and names the setting `allow-untested-version`. |

For the last case, update Waves when a version that supports your Minecraft exists. To start anyway at your own risk, set the key and restart:

```yaml title="plugins/Waves/config.yml"
allow-untested-version: true
```

Waves then logs one warning on every start and uses the newest packet support it has. Plugins built on Waves may break in ways nobody tested.
