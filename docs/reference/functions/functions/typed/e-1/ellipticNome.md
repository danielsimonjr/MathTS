# ellipticNome

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/special/everyday.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/special/everyday.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
ellipticNome(args_0: number): number
ellipticNome(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
ellipticNome(...args: unknown[]): number | Float64Array<ArrayBufferLike>
```

**See Also:** [`ChebyshevU`](../c-1/ChebyshevU.md) · [`DAi`](../d-1/DAi.md) · [`DBi`](../d-1/DBi.md) · [`InverseEllipticNomeQ`](../i-1/InverseEllipticNomeQ.md) · [`Ucheb`](../u-v/Ucheb.md) · [`betaln`](../b-1/betaln.md) · [`binom`](../b-1/binom.md) · [`ellipticCE`](ellipticCE.md)
<!-- END GENERATED -->

Elliptic nome `exp(-pi * K(1 - m) / K(m))` (MATLAB `ellipticNome`, DLMF §19.5.5).

## Details

- `m` — Elliptic parameter.

## Examples

### Basic Examples

```ts
ellipticNome(0.5); // => 0.04321391826377226
```

## See Also

[`InverseEllipticNomeQ`](../i-1/InverseEllipticNomeQ.md) inverts it.
