# db2pow

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/measurements/decibels.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/measurements/decibels.ts)

**Surfaces:** functions export

**Usage**

```ts
db2pow(x: number): number
db2pow(x: SignalInput): number[]
db2pow(x: readonly (readonly number[])[]): number[][]
db2pow(x: unknown): number | number[] | number[][]
db2pow(x: unknown): number | number[] | number[][]
```

**See Also:** [`db`](db.md) · [`enbw`](../e/enbw.md) · [`peak2rms`](../p-1/peak2rms.md) · [`pow2db`](../p-2/pow2db.md) · [`rssq`](../r-2/rssq.md) · [`vectorstrength`](../u-v/vectorstrength.md)
<!-- END GENERATED -->

Power ratio of a decibel value.

## Details

- `db2pow(x)` computes `10^(x / 10)`, the MATLAB `db2pow`; vectors, matrices and higher-rank input map element-wise.

## Examples

### Basic Examples

```ts
db2pow(10); // => 10
```

## See Also

[`pow2db`](../p-2/pow2db.md) is the inverse map, and [`db`](db.md) converts voltage measurements too.
