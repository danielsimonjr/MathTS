# gstd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/robust-stats.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/robust-stats.ts)

**Surfaces:** functions export

**Usage**

```ts
gstd(x: Vec, opts?: { ddof?: number; }): number
```

**See Also:** [`gzscore`](gzscore.md) · [`partialCorrelation`](../p-r/partialCorrelation.md) · [`pmean`](../p-r/pmean.md) · [`siegelSlopes`](../s/siegelSlopes.md) · [`theilSen`](../t-x/theilSen.md)
<!-- END GENERATED -->

Geometric standard deviation: `exp(std(ln x))`.

## Details

- The logarithms use the natural base, and the standard deviation divides by `n - ddof` with `ddof = 1` by default, matching SciPy.
- Every entry must be positive (a `RangeError` otherwise), and the sample needs more values than `ddof`.
- A `VectorMatrix` input takes its vector form.

## Examples

### Basic Examples

```ts
gstd([1, 2, 3, 4]); // => 1.8242475707663655
gstd([1, 4, 9, 16]); // => 3.3278791994469854
```

## See Also

[`gzscore`](gzscore.md) standardizes with the same logarithms; [`pmean`](../p-r/pmean.md) is the generalized mean family the geometric mean starts.
