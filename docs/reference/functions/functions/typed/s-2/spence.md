# spence

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/special/everyday.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/special/everyday.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
spence(args_0: number): number
spence(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
spence(...args: unknown[]): number | Float64Array<ArrayBufferLike>
```

**See Also:** [`ChebyshevU`](../c-1/ChebyshevU.md) · [`DAi`](../d-1/DAi.md) · [`DBi`](../d-1/DBi.md) · [`InverseEllipticNomeQ`](../i-1/InverseEllipticNomeQ.md) · [`Ucheb`](../u-v/Ucheb.md) · [`betaln`](../b-1/betaln.md) · [`binom`](../b-1/binom.md) · [`ellipticCE`](../e-1/ellipticCE.md)
<!-- END GENERATED -->

Spence's dilogarithm `Li_2(1 - z)` for real `z >= 0` (DLMF §25.12).

## Details

- `z` — Real argument; analytic continuation covers the other branches via Euler reflection and Landen identities.

## Examples

### Basic Examples

```ts
spence(1); // => 0
```

## See Also

[`logIntegral`](../l-4/logIntegral.md) and [[`ssinint`](ssinint.md)](ssinint.md) are the other integral family members.
