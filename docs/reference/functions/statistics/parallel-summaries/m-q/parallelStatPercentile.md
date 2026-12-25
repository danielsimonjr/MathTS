# parallelStatPercentile

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/parallel-summaries/cumulative-and-quantiles.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/parallel-summaries/cumulative-and-quantiles.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
parallelStatPercentile(data: Float64Array, p: f64): f64
```

**See Also:** [`parallelStatCumsum`](parallelStatCumsum.md) · [`parallelStatHistogram`](parallelStatHistogram.md) · [`parallelStatQuantile`](parallelStatQuantile.md)
<!-- END GENERATED -->

p-th percentile of a Float64Array, identical to `parallelStatQuantile(data, p / 100)`.

## Details

- `p` must lie in [0, 100]; the sort runs through `sortF64Dispatch`, whose AssemblyScript path takes over only at n >= 1,048,576 and only when the WASM policy allows.

## Examples

### Basic Examples

```ts
parallelStatPercentile(new Float64Array([1, 2, 3, 4]), 50); // => 2.5
```

## See Also

[`parallelStatQuantile`](parallelStatQuantile.md) is the 0-1 form.
