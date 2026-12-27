# nanmedian

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/api-bindings/nan-reductions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/api-bindings/nan-reductions.ts)

**Surfaces:** functions export

**Usage**

```ts
nanmedian(x: object | number, options: NanMedianOptions): unknown
nanmedian(x: object | number, dim: number, options: NanMedianOptions): unknown
nanmedian(x: NumericVectorInput | number[][], dim?: number): number | number[]
```

<!-- END GENERATED -->

Median with NaN omitted (`numpy.nanmedian`).

## Details

- `nanmedian(x, options)` reads `axis`, `keepdims`, `where`, `dtype` and `out` as `median` does, and reduces along `dim` when given; an all-NaN slice gives NaN.

## Examples

### Basic Examples

```ts
nanmedian(
  [
    [1, NaN],
    [3, 4],
  ],
  { axis: 1, keepdims: true }
); // => [[1], [3.5]]
```

## See Also

[`median`](median.md) keeps the NaNs in the order statistic.
