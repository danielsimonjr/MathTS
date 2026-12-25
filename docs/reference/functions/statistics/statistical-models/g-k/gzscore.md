# gzscore

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/robust-stats.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/robust-stats.ts)

**Surfaces:** functions export

**Usage**

```ts
gzscore(x: SampleArray, opts?: { ddof?: number; }): number[]
gzscore(x: VectorMatrix, opts?: { ddof?: number; }): OutputMatrix
```

**See Also:** [`gstd`](gstd.md) · [`partialCorrelation`](../p-r/partialCorrelation.md) · [`pmean`](../p-r/pmean.md) · [`siegelSlopes`](../s/siegelSlopes.md) · [`theilSen`](../t-x/theilSen.md)
<!-- END GENERATED -->

Geometric z-score: `(ln x_i - mean(ln x)) / std(ln x)`.

## Details

- The score is the z-score of the logarithms: positive entries only (`RangeError` otherwise), `ddof = 1` by default, more values than `ddof`.
- A sample whose every entry is equal makes the standard deviation `0` and returns `NaN` in every position.
- An array input returns an array; a `VectorMatrix` input returns the matrix of the same shape.

## Examples

### Basic Examples

```ts
gzscore([1, 4, 9, 16]); // => [-1.321617202407226, -0.16861566557951801, 0.5058469967385546, 0.9843858712481902]
gzscore([2, 2, 2, 2]); // => [NaN, NaN, NaN, NaN]
```

## See Also

[`gstd`](gstd.md) is the scale factor in the denominator; [`pmean`](../p-r/pmean.md) generalizes the mean the scores pivot on.
