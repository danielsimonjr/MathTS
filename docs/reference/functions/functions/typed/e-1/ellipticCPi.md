# ellipticCPi

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/special/everyday.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/special/everyday.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
ellipticCPi(args_0: number, args_1: number): number
ellipticCPi(args_0: number, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
ellipticCPi(args_0: Float64Array<ArrayBufferLike>, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
ellipticCPi(...args: unknown[]): number | Float64Array<ArrayBufferLike>
```

**See Also:** [`ChebyshevU`](../c-1/ChebyshevU.md) · [`DAi`](../d-1/DAi.md) · [`DBi`](../d-1/DBi.md) · [`InverseEllipticNomeQ`](../i-1/InverseEllipticNomeQ.md) · [`Ucheb`](../u-v/Ucheb.md) · [`betaln`](../b-1/betaln.md) · [`binom`](../b-1/binom.md) · [`ellipticCE`](ellipticCE.md)
<!-- END GENERATED -->

Complementary complete elliptic integral of the third kind, `Pi(n, 1 - m)` (MATLAB `ellipticCPi`).

## Details

- `n` — Characteristic.
- `m` — Parameter.

## Examples

### Basic Examples

```ts
ellipticCPi(0.5, 0.25); // => 3.2347734712494653
```

## See Also

[`ellipticPi`](ellipticPi.md).
