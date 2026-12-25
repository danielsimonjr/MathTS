# betaln

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/special/everyday.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/special/everyday.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
betaln(args_0: number, args_1: number): number
betaln(args_0: number, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
betaln(args_0: Float64Array<ArrayBufferLike>, args_1: number): Float64Array<ArrayBufferLike>
betaln(args_0: Float64Array<ArrayBufferLike>, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
betaln(...args: unknown[]): number | Float64Array<ArrayBufferLike>
```

**See Also:** [`ChebyshevU`](../c-1/ChebyshevU.md) · [`DAi`](../d-1/DAi.md) · [`DBi`](../d-1/DBi.md) · [`InverseEllipticNomeQ`](../i-1/InverseEllipticNomeQ.md) · [`Ucheb`](../u-v/Ucheb.md) · [`binom`](binom.md) · [`ellipticCE`](../e-1/ellipticCE.md) · [`ellipticCK`](../e-1/ellipticCK.md)
<!-- END GENERATED -->

Natural logarithm of the Beta function, `ln |B(a, b)|` (SciPy [`betaln`](betaln.md)).

## Details

- `a`, `b` — Positive shape parameters; the log form avoids overflow in products.

## Examples

### Basic Examples

```ts
betaln(2, 3); // => -2.4849066497879977
```

## See Also

[[`binom`](binom.md)](binom.md) for the algebraic form.
