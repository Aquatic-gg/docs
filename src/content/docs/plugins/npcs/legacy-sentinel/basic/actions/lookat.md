---
title: "Look At Actions"
description: "Look-at actions change the model or run actions when a player looks at or away from a Sentinel NPC."
banner:
  content: "Legacy documentation: this page describes Sentinel, the earlier NPC plugin, not the upcoming NPCs plugin. Options and behaviour may differ."
---

Look at actions allow you to change the model or add actions based on if a player is looking at or off a model.

For each model a "bound" area must be set.

```yml
look-at:
  corner1: "-2;-2;-2" # X, Y, Z
  corner2: "2;2;2"
```

## LOOK AT

Once looking at a model within bounds. This example hides a model but shows a different one while sending a test message.

```yml
  look-at-actions:
    - type: message
      message: "You are looking at Example"
    - type: show-player-interactable
      id: state2
    - type: hide-player-interactable
      id: state1
    ...
```

## LOOK OFF

Once looking off a model within bounds. This example shows a model but hides a different one while sending a test
message.

```yml
  look-off-actions:
    - type: message
      message: "You have stopped looking at Example"
    - type: show-player-interactable
      id: state1
    - type: hide-player-interactable
      id: state2
    ...
```
