# percentile

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/axis-reductions/percentiles.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/axis-reductions/percentiles.ts)

**Surfaces:** functions export

**Usage**

```ts
percentile(a: ArrayOpsInput, q: ArrayOpsInput, axis?: AxisArgument | PercentileOptions, options?: PercentileOptions): number | NestedValues<number>
```

**See Also:** [`nanpercentile`](../n-1/nanpercentile.md) · [`nanquantile`](../n-1/nanquantile.md)
<!-- END GENERATED -->

Percentiles along an axis in the NumPy layout.

## Details

- `a` — Array input.
- `q` — Percentile or percentiles, in `0..100`.
- `options` — `{ axis, method, keepdims, weights }` in the NumPy sense.

## Examples

### Basic Examples

```ts
percentile([1, 2, 3, 4], 50); // => 2.5
```

## See Also

[[`nanpercentile`](../n-1/nanpercentile.md)](../n-1/nanpercentile.md) leaves `NaN` out, [[`nanquantile`](../n-1/nanquantile.md)](../n-1/nanquantile.md) works in probabilities.
