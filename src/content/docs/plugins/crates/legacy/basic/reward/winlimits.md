---
title: "Win Limits"
description: "Limit how many times a reward can be won, globally or per player, with an example setup."
banner:
  content: "Legacy documentation: this page describes the previous AquaticCrates release, not the upcoming Crates recode. Options and behaviour may differ."
---

This feature allows you to set rewards to be won either globally or individually a certain amount of times. Look down below for an example setup.

```yml
rewards:
  exampleReward:
    ...
    global-limits:
      ALLTIME: 1 # This reward can be won just once globally
    per-player-limits:
      ALLTIME: 1 # This reward can be won just once per player
```

Here are the following options how often a player can win a reward.

- `ALLTIME`
- `MONTHLY`
- `WEEKLY`
- `DAILY`
