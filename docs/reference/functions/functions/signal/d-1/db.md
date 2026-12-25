# db

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/measurements/decibels.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/measurements/decibels.ts)

**Surfaces:** functions export

**Usage**

```ts
db(x: number, signalType?: 'voltage' | 'power' | number, R?: number): number
db(x: SignalInput, signalType?: 'voltage' | 'power' | number, R?: number): number[]
db(x: unknown, signalType?: 'voltage' | 'power' | number, R?: number): number | number[] | number[][]
db(x: unknown, signalType: 'voltage' | 'power' | number = 'voltage', R?: number): number | number[] | number[][]
```

**See Also:** [`db2pow`](db2pow.md) · [`enbw`](../e/enbw.md) · [`peak2rms`](../p-1/peak2rms.md) · [`pow2db`](../p-2/pow2db.md) · [`rssq`](../r-2/rssq.md) · [`vectorstrength`](../u-v/vectorstrength.md)
<!-- END GENERATED -->

Decibels of a voltage or a power measurement.

## Details

- `db(x, signalType?, R?)` converts to dB: `'voltage'` (default) gives `10 log10(|x|² / R)`, which is `20 log10 |x|` for the default `R = 1`, and `'power'` gives `10 log10(x)`.
- A number returns a number; arrays, matrices and higher-rank input map element-wise or along the lines.

## Examples

### Basic Examples

```ts
db(10); // => 20
db(10, 'power'); // => 10
```

## See Also

[`db2pow`](db2pow.md) and [`pow2db`](../p-2/pow2db.md) convert the power ratio alone.
