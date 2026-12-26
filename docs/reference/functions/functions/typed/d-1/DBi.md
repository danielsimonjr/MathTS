# DBi

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/special/everyday.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/special/everyday.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
DBi(args_0: number): number
DBi(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
DBi(...args: unknown[]): number | Float64Array<ArrayBufferLike>
```

**See Also:** [`ChebyshevU`](../c-1/ChebyshevU.md) · [`DAi`](DAi.md) · [`InverseEllipticNomeQ`](../i-1/InverseEllipticNomeQ.md) · [`Ucheb`](../u-v/Ucheb.md) · [`betaln`](../b-1/betaln.md) · [`binom`](../b-1/binom.md) · [`ellipticCE`](../e-1/ellipticCE.md) · [`ellipticCK`](../e-1/ellipticCK.md)
<!-- END GENERATED -->

Derivative of the Airy function of the second kind, `Bi'(x)` (Mathcad `DBi`).

## Details

- For a real argument `x`, the result equals the fourth entry of `airy(x)`. A zero of this derivative locates a stationary point of `Bi`.

## Examples

### Basic Examples

```ts
DBi(0); // => 0.4482883573538264
```

## See Also

[`airyBiPrime`](../a-1/airyBiPrime.md).
