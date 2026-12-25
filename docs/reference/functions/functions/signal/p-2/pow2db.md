# pow2db

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/measurements/decibels.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/measurements/decibels.ts)

**Surfaces:** functions export

**Usage**

```ts
pow2db(y: number): number
pow2db(y: SignalInput): number[]
pow2db(y: readonly (readonly number[])[]): number[][]
pow2db(y: unknown): number | number[] | number[][]
pow2db(y: unknown): number | number[] | number[][]
```

**See Also:** [`db`](../d-1/db.md) · [`db2pow`](../d-1/db2pow.md) · [`enbw`](../e/enbw.md) · [`peak2rms`](../p-1/peak2rms.md) · [`rssq`](../r-2/rssq.md) · [`vectorstrength`](../u-v/vectorstrength.md)
<!-- END GENERATED -->

Decibels of a power ratio.

## Details

- `pow2db(y)` computes `10 log10(y)`, the MATLAB `pow2db`; vectors, matrices and higher-rank input map element-wise.
- A negative power throws a `RangeError`.

## Examples

### Basic Examples

```ts
pow2db(10); // => 10
```

## See Also

[`db2pow`](../d-1/db2pow.md) is the inverse map.
