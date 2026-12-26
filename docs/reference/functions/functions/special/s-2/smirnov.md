# smirnov

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/wave-and-other/smirnov-tukey-student.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/wave-and-other/smirnov-tukey-student.ts)

**Surfaces:** functions export

**Usage**

```ts
smirnov(n: number, d: number): number
smirnov(n: number | Float64Array<ArrayBufferLike>, d: number | Float64Array<ArrayBufferLike>): Float64Array
smirnov(n: BroadcastArg, d: BroadcastArg): number[]
```

**See Also:** [`smirnovi`](smirnovi.md) · [`stdtridf`](stdtridf.md) · [`tklmbda`](../t-v/tklmbda.md)
<!-- END GENERATED -->

One-sided Kolmogorov-Smirnov survival function `Q_KS(n, d)`.

## Details

- `scipy.special.smirnov(n, d)`; `n` a positive integer, `d` the deviation. The two-sided statistic's survival is `kolmogorov`.

## Examples

### Basic Examples

```ts
smirnov(3, 0.5); // => 0.1666666666666667
```

## See Also

[`smirnovi`](smirnovi.md), [`kolmogorov`](../k-1/kolmogorov.md).
