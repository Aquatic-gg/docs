---
title: "Reward Showcase"
description: "The reward showcase system controls how each reward is displayed in animations, with a config example."
banner:
  content: "Legacy documentation: this page describes the previous AquaticCrates release, not the upcoming Crates recode. Options and behaviour may differ."
---

Reward showcase is a relatively new system which simplifies how rewards are displayed in animations. It gives the option to change every single reward and how it handles. For example: type, interactable, hologram, and more...

**Example**
```yml
showcase:
  type: EMPTY
  hologram: []
  hologram-translation: "x;y;z"
  interactables:
    - type: MODELENGINE
      model: example_model
      offset: "0;0;0"
  spawn-actions:
    - type: message
      message: "Reward showcase has been spawned"
  despawn-actions:
    - type: message
      message: "Reward showcase has been despawned"
```

Options:
- ``hologram`` - Hologram of the showcase, read more in the **Hologram** page!

- ``hologram-translation`` - Offset from the base location of the spawned reward showcase.

- ``interactables`` - Interactables that are going to be spawned along with the reward showcase.

- ``spawn-actions`` - Animation actions that are going to be executed when the reward showcase is spawned.

- ``despawn-actions`` - Animation actions that are going to be executed when the reward showcase is despawned or reward of the showcase is updated.

[Holograms](/plugins/crates/legacy/miscellaneous/holograms/)
[Visuals (Interactables)](/plugins/crates/legacy/basic/visuals/)

### AVAILABLE PLACEHOLDERS

- All animation placeholders
- ``%reward-name%``
- ``%chance%``
- ``%rarity-name%``
- ``%rarity-id%``
- ``%reward-var:<ID>%`` - Reward variable

## DEFAULT REWARD SHOWCASE

In AquaticCrates you can specify default reward showcase per each crate. Using this you won't need to specify showcase to each of your rewards. Additionally rewards got an ability of overriding the showcase while the option is specified in the reward's config section.

```yml
key:
  ...
interactables:
  ...
showcase: # Default showcase
  type: EMPTY
  hologram: []
  hologram-translation: "x;y;z"
  interactables:
    - type: MODELENGINE
      model: example_model
      offset: "0;0;0"
  spawn-actions:
    - type: message
      message: "Reward showcase has been spawned"
  despawn-actions:
    - type: message
      message: "Reward showcase has been despawned"
rewards:
  example-reward: # This reward has the default showcase
    item:
      material: STONE
    actions:
      - type: message
        message: "Example Reward!"
  another-reward: # This reward overrides the default showcase
    item:
      material: STONE
    actions:
      - type: message
        message: "Example Reward!"
    showcase: # The showcase override
      type: EMPTY
      hologram: []
      hologram-translation: "x;y;z"
      interactables:
        - type: MODELENGINE
          model: example_model
          offset: "0;0;0"
      spawn-actions: []
      despawn-actions: []
```

## ITEM REWARD SHOWCASE

This type spawns an item entity (same as dropped item).

```yml
showcase:
  type: ITEM
  item:
    material: STONE
  hologram: []
  hologram-translation: "x;y;z"
  interactables:
    - type: MODELENGINE
      model: example_model
      offset: "0;0;0"
  spawn-actions:
    - type: message
      message: "Reward showcase has been spawned"
  despawn-actions:
    - type: message
      message: "Reward showcase has been despawned"
```

Options:
- ``item`` - Item, that is going to be used for the item showcase. You can completely ignore this option if you want to use the item of the reward!

[Item Settings](/plugins/crates/legacy/miscellaneous/itemsettings/)

## EMPTY REWARD SHOWCASE
This showcase type was created in order to have complete freedom of what you want to spawn, etc.

Empty Reward showcase does not spawn anything on its own, it only spawns the Interactables, Hologram and the executed actions.

```yml
showcase:
  type: EMPTY
  hologram: []
  hologram-translation: "x;y;z"
  interactables:
    - type: MODELENGINE
      model: example_model
      offset: "0;0;0"
  spawn-actions: []
  despawn-actions: []
```
