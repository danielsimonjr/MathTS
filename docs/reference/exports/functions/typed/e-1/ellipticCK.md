# ellipticCK

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/special/everyday.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/special/everyday.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
ellipticCK(args_0: number): number
ellipticCK(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
ellipticCK(...args: unknown[]): number | Float64Array<ArrayBufferLike>
```

**See Also:** [`ChebyshevU`](../c-1/ChebyshevU.md) · [`DAi`](../d-1/DAi.md) · [`DBi`](../d-1/DBi.md) · [`InverseEllipticNomeQ`](../i-1/InverseEllipticNomeQ.md) · [`Ucheb`](../u-v/Ucheb.md) · [`betaln`](../b-1/betaln.md) · [`binom`](../b-1/binom.md) · [`ellipticCE`](ellipticCE.md)
<!-- END GENERATED -->

Complementary complete elliptic integral of the first kind, `K(1 - m)` (MATLAB `ellipticCK`).

## Details

- The parameter is `m = k²` for modulus `k`. The complementary integral diverges at `m = 0` and takes the value `π/2` at `m = 1`.

## Examples

### Basic Examples

```ts
ellipticCK(0.5); // => 1.8540746773013717
```

## See Also

[`ellipticK`](ellipticK.md) is the non-complementary form.
