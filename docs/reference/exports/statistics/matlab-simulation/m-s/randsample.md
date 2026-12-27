# randsample

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/matlab-simulation/random-selection.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/matlab-simulation/random-selection.ts)

**Surfaces:** functions export

**Usage**

```ts
randsample(population: number, k: number, options?: RandsampleOptions): number[]
randsample<T>(population: ArrayLike<T>, k: number, options?: RandsampleOptions): T[]
```

<!-- END GENERATED -->

Random sample of a population, with or without replacement and weights.

## Details

- Pass items directly or use an integer `n` for the population `1..n`. By default the draw selects distinct positions, so `k` cannot exceed the population size.
- `weights` requires `replacement: true`. Supply one finite, nonnegative weight per item with a positive total. A zero weight excludes that item.

## Examples

### Basic Examples

```ts
randsample(10, 3, { seed: 1 }); // => [5, 8, 3]
```

### Options

The second item has nine times the chance of the first on every draw. Use a seed to repeat the sequence.

```ts
randsample(['a', 'b'], 5, { replacement: true, weights: [1, 9], seed: 1 }).join(''); // => 'bbabb'
```

## See Also

[`datasample`](../../matlab-procedures/a-t/datasample.md) samples rows of a matrix; [`pickRandom`](../../random-variables/p-s/pickRandom.md) always repeats.
