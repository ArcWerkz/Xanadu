# Locomotion Modifier Runtime

## Ownership

- The Locomotion Tuner authors Walk/Jog cycles and reusable modifier definitions.
- Gameplay systems own event meaning and call modifier activation/release.
- Spatial Authority owns the runtime modifier evaluator.
- The evaluated movement profile is consumed by the animated player locomotion system when that world actor is available.

The modifier runtime does not own player health, world position, movement input, or rendering.

## Runtime access

Resolve Spatial Authority through the runtime and obtain its modifier service:

```js
const modifiers = runtime.getAuthority("spatial").getLocomotionModifiers();

modifiers.activate("pressured", "encounter:stalker-near");
modifiers.release("pressured", "encounter:stalker-near");
```

Activation sources are reference-counted by source ID. Releasing one source does not cancel another system's activation of the same modifier.

## Current gameplay event mapping

The runtime subscribes to Gameplay State Authority. When effective Player HP is below effective maximum HP, it activates `wounded` using source ID `gameplay:player-wounded`. When Player HP returns to maximum, it releases that source.

This deliberately treats any health loss as wounded for now. A more selective injury threshold or named injury events can be introduced without changing the modifier evaluator.

## Crossfading and composition

Each definition may specify:

- `fadeInSeconds`
- `fadeOutSeconds`
- `controls.cadence`
- `controls.stride`
- `controls.impact`
- `controls.sway`
- `controls.stabilize`

The runtime uses a smoothstep transition between current and target influence. Multiple active modifiers compose multiplicatively in stable activation order, matching the editor preview model.

The evaluator is sampled on demand:

```js
const composed = modifiers.evaluate({
  cadence: 1,
  stride: 1,
  impact: 1,
  sway: 1,
  stabilize: 1
});
```

It returns `movement`, active modifier weights, and a revision. Editor-exported definitions can be supplied with `setDefinitions(definitions)`.

## Current integration boundary

The current World Instance movement implementation is discrete, one-tile exploration movement. It does not yet expose an animated player world actor or a continuous locomotion update loop. This runtime therefore provides event activation, release, crossfade evaluation, and a stable Spatial API, but it does not yet physically animate the player. The next world-actor/animation integration should sample `evaluate()` and apply its composed result to the actor's gait.
