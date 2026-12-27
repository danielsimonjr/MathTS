# DAi

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/special/everyday.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/special/everyday.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
DAi(args_0: number): number
DAi(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
DAi(...args: unknown[]): number | Float64Array<ArrayBufferLike>
```

**See Also:** [`ChebyshevU`](../c-1/ChebyshevU.md) · [`DBi`](DBi.md) · [`InverseEllipticNomeQ`](../i-1/InverseEllipticNomeQ.md) · [`Ucheb`](../u-v/Ucheb.md) · [`betaln`](../b-1/betaln.md) · [`binom`](../b-1/binom.md) · [`ellipticCE`](../e-1/ellipticCE.md) · [`ellipticCK`](../e-1/ellipticCK.md)
<!-- END GENERATED -->

Derivative of the Airy function of the first kind, `Ai'(x)` (Mathcad `DAi`).

## Details

- `x` — Real argument. `airyAiPrime` is the SciPy-spelled name of the same function.

## Examples

### Basic Examples

```ts
DAi(0); // => -0.2588194037928068
```

## See Also

[`airyAiPrime`](../a-1/airyAiPrime.md).
