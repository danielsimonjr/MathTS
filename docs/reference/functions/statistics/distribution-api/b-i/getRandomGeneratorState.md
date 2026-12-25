# getRandomGeneratorState

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-api/random-state.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-api/random-state.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
getRandomGeneratorState(): RandomGeneratorState
```

**See Also:** [`blockRandom`](blockRandom.md) · [`randomStateDraw`](../l-t/randomStateDraw.md) · [`setRandomGeneratorState`](../l-t/setRandomGeneratorState.md)
<!-- END GENERATED -->

Immutable snapshot of the Wolfram-style PRNG state.

## Details

- `getRandomGeneratorState()` returns `{ algorithm: 'xoshiro128**', state: [w0, w1, w2, w3] }`; pass it to `setRandomGeneratorState` to replay the exact stream.

## Examples

### Basic Examples

```ts
getRandomGeneratorState().algorithm; // => 'xoshiro128**'
```

## See Also

[`setRandomGeneratorState`](../l-t/setRandomGeneratorState.md) restores it.
