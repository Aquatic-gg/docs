---
title: "Nearby Actions"
description: "Nearby actions change the model or run actions when a player comes within range of a Sentinel NPC."
banner:
  content: "Legacy documentation: this page describes Sentinel, the earlier NPC plugin, not the upcoming NPCs plugin. Options and behaviour may differ."
---

Nearby actions allow you to change the model or run an action when a player reaches within the range of the model.

```yml
nearby-actions:
  - range: 10 # Blocks
    cooldown: 100 # Ticks - so players cannot spam the nearby actions
    actions:
      - type: play-model-animation
        animation: example
      - type: message
        message: "You have entered the range"
      ...
```
