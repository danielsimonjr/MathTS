# binom

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/special/everyday.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/special/everyday.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
binom(args_0: number, args_1: number): number
binom(args_0: number, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
binom(args_0: Float64Array<ArrayBufferLike>, args_1: number): Float64Array<ArrayBufferLike>
binom(args_0: Float64Array<ArrayBufferLike>, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
binom(...args: unknown[]): number | Float64Array<ArrayBufferLike>
```

**See Also:** [`ChebyshevU`](../c-1/ChebyshevU.md) · [`DAi`](../d-1/DAi.md) · [`DBi`](../d-1/DBi.md) · [`InverseEllipticNomeQ`](../i-1/InverseEllipticNomeQ.md) · [`Ucheb`](../u-v/Ucheb.md) · [`betaln`](betaln.md) · [`ellipticCE`](../e-1/ellipticCE.md) · [`ellipticCK`](../e-1/ellipticCK.md)
<!-- END GENERATED -->

Binomial coefficient `C(n, k)`, exact for integer inputs where representable.

## Details

- `n`, `k` — Integers (or arrays); `k` outside `0..n` gives 0.

## Examples

### Basic Examples

```ts
binom(5, 2); // => 10
```

## See Also

[[`composition`](../c-3/composition.md)](../c-3/composition.md) counts ordered parts, [`bellNumbers`](bellNumbers.md) counts set partitions.
