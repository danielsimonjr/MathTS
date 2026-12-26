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

Evaluate the Chebyshev polynomial of the second kind with the capitalized spelling.

## Details

- `ChebyshevU(n, x)` evaluates `Uₙ(x)` at degree `n`. For example, `U₂(x) = 4x² − 1`.

## Examples

### Basic Examples

```ts
ChebyshevU(2, 0.5); // => 0
```

## See Also

Use [`chebyshevU`](../c-2/chebyshevU-2.md) for the lowercase spelling.
