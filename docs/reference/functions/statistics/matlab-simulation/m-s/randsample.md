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

- `randsample(population, k, options?)` takes the items (or an integer `n` for `1..n`); `replacement` (default false) allows repeats and `weights` biases the draw.

## Examples

### Basic Examples

```ts
randsample(10, 3, { seed: 1 }).length; // => 3
randsample(['a', 'b'], 5, { replacement: true, weights: [1, 9], seed: 1 }).join(''); // => 'bbabb'
```

## See Also

[`datasample`](../../matlab-procedures/a-t/datasample.md) samples rows of a matrix; [`pickRandom`](../../random-variables/p-s/pickRandom.md) always repeats.
