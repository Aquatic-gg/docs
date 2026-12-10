---
title: Installation
description: General steps for installing an Aquatic plugin on a server.
---

These steps apply to every Aquatic plugin. Plugin-specific requirements are listed in the section of that plugin once it is documented.

1. Stop the server.
2. Place the plugin jar in the `plugins` folder of the server.
3. Make sure the Waves framework is installed if the plugin lists it as a dependency.
4. Start the server and check the console for errors.
5. Edit the files the plugin created in its folder under `plugins`, then reload or restart as the plugin instructs.

Always keep a backup of the plugin folder before updating a plugin.
