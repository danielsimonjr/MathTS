# randomStateDraw

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-api/random-state.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-api/random-state.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
randomStateDraw(): f64
```

**See Also:** [`blockRandom`](../b-i/blockRandom.md) · [`getRandomGeneratorState`](../b-i/getRandomGeneratorState.md) · [`setRandomGeneratorState`](setRandomGeneratorState.md)
<!-- END GENERATED -->

One uniform draw in [0, 1) from the active `RandomGeneratorState` stream.

## Details

- `randomStateDraw()` advances the xoshiro128** state used by this Wolfram-style stream; `setRandomGeneratorState` seeds or restores it.

## Examples

### Basic Examples

```ts
setRandomGeneratorState(1);
randomStateDraw(); // => 0.09156953264027834
setRandomGeneratorState(1);
randomStateDraw(); // => 0.09156953264027834
```

## See Also

[`blockRandom`](../b-i/blockRandom.md) isolates the stream around a callback.
