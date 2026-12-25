# randomVariate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/random-generators/wolfram-random.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/random-generators/wolfram-random.ts)

**Surfaces:** functions export

**Usage**

```ts
randomVariate(dist: VariateDistribution, size?: RandomSize, options?: RandomVariateOptions): number | Float64Array | number[] | NestedArray<number>
```

**See Also:** [`randomComplex`](randomComplex.md) · [`randomGeneratorState`](randomGeneratorState.md) · [`randomInstance`](randomInstance.md) · [`randomPermutation`](randomPermutation.md) · [`randomSeeding`](randomSeeding.md) · [`randomWord`](randomWord.md)
<!-- END GENERATED -->

Random variates from any univariate or multivariate distribution (Wolfram `RandomVariate`).

## Details

- `randomVariate(dist)` is one variate, `randomVariate(dist, n)` a Float64Array of `n`, and a shape tuple gives nested arrays; multivariate distributions draw whole vectors.
- `options.rng` (a `Generator` or `() => number`) or `options.seed` selects the stream; without them the active Wolfram stream is used.

## Examples

### Basic Examples

```ts
randomSeeding(42);
Array.from(randomVariate(normalDist(5, 2), 4)); // => [3.672535370036153, 4.641408593852239, 9.296584430610839, 5.331979848195126]
```

## See Also

{randomInstance@random-generators} samples under constraints; {rng@random-generators} and {defaultRng@random-generators} build the streams.
