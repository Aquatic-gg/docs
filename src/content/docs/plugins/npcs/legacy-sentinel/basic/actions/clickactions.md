---
title: "Click Actions"
description: "Click actions run when a player clicks a Sentinel NPC, per click type: left, right and shift variants."
banner:
  content: "Legacy documentation: this page describes Sentinel, the earlier NPC plugin, not the upcoming NPCs plugin. Options and behaviour may differ."
---

Click actions are when players click on the npc.

## TYPES

What type of hit should we register.

Options: `LEFT`, `RIGHT`, `SHIFT_LEFT`, `SHIFT_RIGHT

```yml
click-actions:
  - types:
      - LEFT
      - SHIFT_LEFT
    actions:
      ... # Look at actions page for more info
```
