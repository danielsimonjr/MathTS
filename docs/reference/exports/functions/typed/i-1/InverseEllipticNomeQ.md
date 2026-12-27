# InverseEllipticNomeQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/special/everyday.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/special/everyday.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
InverseEllipticNomeQ(args_0: number): number
InverseEllipticNomeQ(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
InverseEllipticNomeQ(...args: unknown[]): number | Float64Array<ArrayBufferLike>
```

**See Also:** [`ChebyshevU`](../c-1/ChebyshevU.md) · [`DAi`](../d-1/DAi.md) · [`DBi`](../d-1/DBi.md) · [`Ucheb`](../u-v/Ucheb.md) · [`betaln`](../b-1/betaln.md) · [`binom`](../b-1/binom.md) · [`ellipticCE`](../e-1/ellipticCE.md) · [`ellipticCK`](../e-1/ellipticCK.md)
<!-- END GENERATED -->

Inverse elliptic nome: solve `ellipticNome(m) = q` for `m` (Mathematica `InverseEllipticNomeQ`).

## Details

- `q` — Nome in `(0, 1)`.

## Examples

### Basic Examples

```ts
InverseEllipticNomeQ(0.5); // => 0.99998952213731
```

## See Also

[`ellipticNome`](../e-1/ellipticNome.md).
