# blockRandom

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-api/random-state.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-api/random-state.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
blockRandom<T>(fn: (rng: () => f64) => T, opts?: BlockRandomOptions): T
```

**See Also:** [`getRandomGeneratorState`](getRandomGeneratorState.md) · [`randomStateDraw`](../l-t/randomStateDraw.md) · [`setRandomGeneratorState`](../l-t/setRandomGeneratorState.md)
<!-- END GENERATED -->

Run a callback with an isolated random generator state (Wolfram `BlockRandom`).

## Details

- `blockRandom(fn, opts?)` saves the stream, pushes a seed frame for the shared `random()`/`randomInt()`/`pickRandom()` draws, and restores everything in a `finally`, even when `fn` throws; `fn` receives its own uniform `[0, 1)` RNG.
- `opts.seed` fixes the local stream; without it the frame seeds from fresh entropy.

## Examples

### Basic Examples

```ts
blockRandom((rng) => rng() < 1, { seed: 7 }); // => true
```

## See Also

[`randomSeeding`](../../random-generators/d-r/randomSeeding.md) is the Wolfram stream form.
