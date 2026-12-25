# rssq

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/measurements/decibels.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/measurements/decibels.ts)

**Surfaces:** functions export

**Usage**

```ts
rssq(x: SignalInput, opts?: LevelOptions): number
rssq(x: unknown, opts?: LevelOptions): number | number[]
rssq(x: unknown, opts?: LevelOptions): number | number[]
```

**See Also:** [`db`](../d-1/db.md) · [`db2pow`](../d-1/db2pow.md) · [`enbw`](../e/enbw.md) · [`peak2rms`](../p-1/peak2rms.md) · [`pow2db`](../p-2/pow2db.md) · [`vectorstrength`](../u-v/vectorstrength.md)
<!-- END GENERATED -->

Root sum of squares.

## Details

- `rssq(x, opts?)` computes `sqrt(Σ |x|²)`, the MATLAB `rssq`, along the lines of a vector or the columns of a matrix.

## Examples

### Basic Examples

```ts
rssq([1, 2, 2]); // => 3
```

## See Also

[`peak2rms`](../p-1/peak2rms.md) is the ratio of the peak of the same signal to its RMS.
