# sepfir2d

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/correlation/correlate-2d.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/correlation/correlate-2d.ts)

**Surfaces:** functions export

**Usage**

```ts
sepfir2d(input: readonly (readonly number[])[], hrow: readonly number[] | Float64Array, hcol: readonly number[] | Float64Array): number[][]
```

**See Also:** [`correlate2d`](../c-2/correlate2d.md) · [`correlationLags`](../c-2/correlationLags.md) · [`orderFilter`](../n-o/orderFilter.md)
<!-- END GENERATED -->

Convolve a 2-D array with a separable FIR filter.

## Details

- `sepfir2d(input, hrow, hcol)` filters along each row with `hrow` and then along each column with `hcol`, matching `scipy.signal.sepfir2d`.
- The input is extended by mirror images that repeat the edge sample; the result has the size of `input`.
- Both filters must have odd length.

## Examples

### Basic Examples

```ts
sepfir2d(
  [
    [0, 0, 0],
    [0, 1, 0],
    [0, 0, 0],
  ],
  [1, 2, 1],
  [1, 2, 1]
); // => [[1, 2, 1], [2, 4, 2], [1, 2, 1]]
```

## See Also

[`correlate2d`](../c-2/correlate2d.md) works with the general, not separable, 2-D filter.
