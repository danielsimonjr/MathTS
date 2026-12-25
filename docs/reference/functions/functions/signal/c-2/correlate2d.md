# correlate2d

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/correlation/correlate-2d.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/correlation/correlate-2d.ts)

**Surfaces:** functions export

**Usage**

```ts
correlate2d(in1: readonly (readonly number[])[], in2: readonly (readonly number[])[], modeOrOpts?: ConvMode | Correlate2dOptions, boundary?: Correlate2dBoundary, fillvalue?: number): number[][]
```

**See Also:** [`correlationLags`](correlationLags.md) · [`orderFilter`](../n-o/orderFilter.md) · [`sepfir2d`](../s-1/sepfir2d.md)
<!-- END GENERATED -->

Cross-correlate two real 2-D arrays.

## Details

- `correlate2d(in1, in2, modeOrOpts?, boundary?, fillvalue?)` computes `out[k, l] = sum in1[i + k, j + l] * in2[i, j]`, matching `scipy.signal.correlate2d`.
- The mode is `'full'` (default), `'same'` (size of `in1`) or `'valid'`; in `'valid'` one array must cover the other in both dimensions, and the result of two smaller arrays is the reversed correlation of the exchanged arrays, as in SciPy.
- The boundary is `'fill'` (default) with the padding value `fillvalue` (default 0), `'wrap'` (circular) or `'symm'` (mirrored with the edge repeated).
- The third argument is a mode string or an options object `{ mode, boundary, fillvalue }`.

## Examples

### Basic Examples

```ts
correlate2d(
  [
    [1, 2],
    [3, 4],
  ],
  [
    [1, 0],
    [0, 1],
  ],
  'valid'
); // => [[5]]
```

### Scope

```ts
correlate2d(
  [[1]],
  [
    [1, 2],
    [3, 4],
  ],
  'valid'
); // => [[4, 3], [2, 1]]
```

## See Also

[`correlationLags`](correlationLags.md) gives the lag of each element of a 1-D correlation, and [`conv2`](conv2.md) convolves instead of correlating.
