# log_ndtr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/special/everyday.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/special/everyday.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
log_ndtr(args_0: number): number
log_ndtr(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
log_ndtr(...args: unknown[]): number | Float64Array<ArrayBufferLike>
```

**See Also:** [`ChebyshevU`](../c-1/ChebyshevU.md) · [`DAi`](../d-1/DAi.md) · [`DBi`](../d-1/DBi.md) · [`InverseEllipticNomeQ`](../i-1/InverseEllipticNomeQ.md) · [`Ucheb`](../u-v/Ucheb.md) · [`betaln`](../b-1/betaln.md) · [`binom`](../b-1/binom.md) · [`ellipticCE`](../e-1/ellipticCE.md)
<!-- END GENERATED -->

Log of the standard normal CDF, accurate deep into the left tail (SciPy [`log_ndtr`](log_ndtr.md)).

## Details

- `x` — Quantile; `log_ndtr(-40)` stays accurate while `log` of a rounded CDF would lose it.

## Examples

### Basic Examples

```ts
log_ndtr(0); // => -0.6931471805599453
```

## See Also

[`logNdtr`](logNdtr.md) is the camelCase alias, [[`logit`](logit.md)](logit.md) the log-odds form.
