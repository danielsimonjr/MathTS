# correlationLags

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/correlation/correlate-2d.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/correlation/correlate-2d.ts)

**Surfaces:** functions export

**Usage**

```ts
correlationLags(in1Len: number, in2Len: number, mode: ConvMode = 'full'): number[]
```

**See Also:** [`correlate2d`](correlate2d.md) · [`orderFilter`](../n-o/orderFilter.md) · [`sepfir2d`](../s-1/sepfir2d.md)
<!-- END GENERATED -->

Lag of each element of a 1-D cross-correlation.

## Details

- `correlationLags(in1Len, in2Len, mode?)` returns the lags of `in1` relative to `in2`, in the order of the correlation output, matching `scipy.signal.correlation_lags`.
- The mode is `'full'` (default), `'same'` or `'valid'`.
- Both lengths must be positive integers, or the call throws.

## Examples

### Basic Examples

```ts
correlationLags(4, 2); // => [-1, 0, 1, 2, 3]
```

## See Also

[`correlate2d`](correlate2d.md) is the two-dimensional correlation.
