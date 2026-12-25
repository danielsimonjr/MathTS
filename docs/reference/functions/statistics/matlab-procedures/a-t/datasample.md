# datasample

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/matlab-procedures/resampling.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/matlab-procedures/resampling.ts)

**Surfaces:** functions export

**Usage**

```ts
datasample<T>(data: readonly T[], k: number, options?: DatasampleOptions): DatasampleResult<T>
```

**See Also:** [`bootstrp`](bootstrp.md)
<!-- END GENERATED -->

Draws `k` observations with or without replacement, optionally weighted.

## Details

- `datasample(data, k, options?)`: `replace: false` draws without replacement (each step proportional to the weights of the remaining observations), `weights` gives one weight per observation, and `dim` picks the axis of a matrix; `seed` or `stream` fixes the run.
- `pickRandom` always draws with replacement.

## Examples

### Basic Examples

```ts
datasample([10, 20, 30], 3, { replace: false, seed: 1 }).sample.slice().sort(); // => [10, 20, 30]
datasample(
  [
    [1, 2],
    [3, 4],
    [5, 6],
  ],
  2,
  { replace: false, seed: 2 }
).sample.length; // => 2
```

## See Also

[`pickRandom`](../../random-variables/p-s/pickRandom.md) draws with replacement; [`bootstrp`](bootstrp.md) resamples a statistic.
