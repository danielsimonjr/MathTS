# peak2rms

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/measurements/decibels.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/measurements/decibels.ts)

**Surfaces:** functions export

**Usage**

```ts
peak2rms(x: SignalInput, opts?: LevelOptions): number
peak2rms(x: unknown, opts?: LevelOptions): number | number[]
peak2rms(x: unknown, opts?: LevelOptions): number | number[]
```

**See Also:** [`db`](../d-1/db.md) · [`db2pow`](../d-1/db2pow.md) · [`enbw`](../e/enbw.md) · [`pow2db`](../p-2/pow2db.md) · [`rssq`](../r-2/rssq.md) · [`vectorstrength`](../u-v/vectorstrength.md)
<!-- END GENERATED -->

Peak-to-RMS ratio (crest factor).

## Details

- `peak2rms(x, opts?)` computes `max |x| / rms(x)`, the MATLAB `peak2rms`, along the lines of a vector or the columns of a matrix.
- A line whose RMS is 0 gives `Infinity` when the peak is above 0, and `0 / 0` (`NaN`) when the whole line is 0.

## Examples

### Basic Examples

```ts
peak2rms([1, 0, -1]); // => 1.224744871391589
```

## See Also

[`rssq`](../r-2/rssq.md) is the sum of squares that feeds the RMS.
