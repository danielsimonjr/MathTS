# EntropyFilter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/wolfram-neighborhood-filters.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/wolfram-neighborhood-filters.ts)

**Surfaces:** functions export

**Usage**

```ts
EntropyFilter(data: readonly number[] | Float64Array, r: NeighborhoodRadius): number[]
EntropyFilter(data: readonly (readonly number[])[], r: NeighborhoodRadius): number[][]
EntropyFilter(data: unknown, r: NeighborhoodRadius): unknown
EntropyFilter(data: unknown, r: NeighborhoodRadius): unknown
```

**See Also:** [`CornerFilter`](../c-1/CornerFilter.md) · [`KuwaharaFilter`](../k/KuwaharaFilter.md) · [`MaxFilter`](../m-1/MaxFilter.md) · [`MinFilter`](../m-1/MinFilter.md) · [`RidgeFilter`](../r-1/RidgeFilter.md)
<!-- END GENERATED -->

Shannon entropy filter of a neighborhood.

## Details

- `EntropyFilter(data, r)` replaces each element by the entropy `-Σ p ln p` (natural logarithm) of the relative frequencies of the distinct values in its range-`r` neighborhood, smaller at the edges (Wolfram `EntropyFilter`).
- `entropyfilt` is the MATLAB image form, with 256 gray levels and a logarithm to base 2.

## Examples

### Basic Examples

```ts
EntropyFilter([1, 1, 2, 2], 1); // => [0, 0.6365141682948128, 0.6365141682948128, 0]
```

## See Also

[`MinFilter`](../m-1/MinFilter.md) documents the neighborhood shape.
