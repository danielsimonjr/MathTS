# logit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/special/everyday.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/special/everyday.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
logit(args_0: number): number
logit(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
logit(...args: unknown[]): number | Float64Array<ArrayBufferLike>
```

**See Also:** [`ChebyshevU`](../c-1/ChebyshevU.md) · [`DAi`](../d-1/DAi.md) · [`DBi`](../d-1/DBi.md) · [`InverseEllipticNomeQ`](../i-1/InverseEllipticNomeQ.md) · [`Ucheb`](../u-v/Ucheb.md) · [`betaln`](../b-1/betaln.md) · [`binom`](../b-1/binom.md) · [`ellipticCE`](../e-1/ellipticCE.md)
<!-- END GENERATED -->

Log-odds `ln(p / (1 - p))` (SciPy [`logit`](logit.md)).

## Details

- `p` — Probability in `(0, 1)`. The inverse is [`expit`](../e-2/expit.md).

## Examples

### Basic Examples

```ts
logit(0.8); // => 1.3862943611198908
```

## See Also

[[`expit`](../e-2/expit.md)](../e-2/expit.md) inverts it.
