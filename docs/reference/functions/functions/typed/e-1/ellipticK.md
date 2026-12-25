# ellipticK

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/special/elliptic.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/special/elliptic.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
ellipticK(args_0: number): number
ellipticK(args_0: bigint): number
ellipticK(args_0: Complex): Complex
ellipticK(args_0: BigNumber): number
ellipticK(args_0: Fraction): number
ellipticK(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
ellipticK(...args: unknown[]): number | Float64Array<ArrayBufferLike> | Complex
```

**See Also:** [`ellipticE`](ellipticE.md)
<!-- END GENERATED -->

Complete elliptic integral of the first kind `K(m)`.

## Details

- `m` — Parameter.

## Examples

### Basic Examples

```ts
ellipticK(0.5); // => 1.8540746773013717
```

## See Also

[`ellipticCK`](ellipticCK.md) complements it.
