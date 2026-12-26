# ellipticCE

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/special/everyday.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/special/everyday.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
ellipticCE(args_0: number): number
ellipticCE(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
ellipticCE(...args: unknown[]): number | Float64Array<ArrayBufferLike>
```

**See Also:** [`ChebyshevU`](../c-1/ChebyshevU.md) · [`DAi`](../d-1/DAi.md) · [`DBi`](../d-1/DBi.md) · [`InverseEllipticNomeQ`](../i-1/InverseEllipticNomeQ.md) · [`Ucheb`](../u-v/Ucheb.md) · [`betaln`](../b-1/betaln.md) · [`binom`](../b-1/binom.md) · [`ellipticCK`](ellipticCK.md)
<!-- END GENERATED -->

Complementary complete elliptic integral of the second kind, `E(1 - m)` (MATLAB `ellipticCE`).

## Details

- The input is the parameter `m = k²` for modulus `k`. The complementary parameter is `1 − m`, so the endpoint values are `E(1) = 1` and `E(0) = π/2`.

## Examples

### Basic Examples

```ts
ellipticCE(0.5); // => 1.3506438810476753
```

### Properties and Relations

Evaluate the complementary integral using the ordinary second-kind function.

```ts
ellipticCE(0.25) - ellipticE(0.75); // => 0
```

## See Also

[`ellipticE`](ellipticE.md).
