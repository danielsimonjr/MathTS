# setRandomGeneratorState

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-api/random-state.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-api/random-state.ts)

**Surfaces:** functions export

**Usage**

```ts
setRandomGeneratorState(stateOrSeed: RandomGeneratorState | number | string): RandomGeneratorState
```

**See Also:** [`blockRandom`](../b-i/blockRandom.md) · [`getRandomGeneratorState`](../b-i/getRandomGeneratorState.md) · [`randomStateDraw`](randomStateDraw.md)
<!-- END GENERATED -->

Restore a saved PRNG state, or reseed from a numeric or string seed.

## Details

- `setRandomGeneratorState(stateOrSeed)` takes a snapshot or a seed and returns the newly active state.

## Examples

### Basic Examples

```ts
setRandomGeneratorState(1);
randomStateDraw(); // => 0.09156953264027834
```

## See Also

[`getRandomGeneratorState`](../b-i/getRandomGeneratorState.md) captures the state.
