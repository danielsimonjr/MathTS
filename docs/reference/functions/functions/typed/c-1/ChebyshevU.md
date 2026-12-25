# ChebyshevU

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/special/everyday.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/special/everyday.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
ChebyshevU(args_0: number, args_1: number): number
ChebyshevU(args_0: number, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
ChebyshevU(args_0: number, args_1: string): string
ChebyshevU(...args: unknown[]): string | number | number[] | Float64Array<ArrayBufferLike>
```

**See Also:** [`DAi`](../d-1/DAi.md) · [`DBi`](../d-1/DBi.md) · [`InverseEllipticNomeQ`](../i-1/InverseEllipticNomeQ.md) · [`Ucheb`](../u-v/Ucheb.md) · [`betaln`](../b-1/betaln.md) · [`binom`](../b-1/binom.md) · [`ellipticCE`](../e-1/ellipticCE.md) · [`ellipticCK`](../e-1/ellipticCK.md)
<!-- END GENERATED -->

Chebyshev polynomial of the second kind `U_n(x)`.

## Details

- `n`, `x` — Degree and evaluation point.

## Examples

### Basic Examples

```ts
chebyshevU(2, 0.5); // => 0
```

## See Also

[`chebyshevT`](../c-2/chebyshevT.md).
