# ellipticE

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/special/elliptic.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/special/elliptic.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
ellipticE(args_0: number): number
ellipticE(args_0: bigint): number
ellipticE(args_0: number, args_1: number): number
ellipticE(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
ellipticE(args_0: Complex): Complex
ellipticE(args_0: Fraction): number
ellipticE(args_0: BigNumber): number
ellipticE(...args: unknown[]): number | Float64Array<ArrayBufferLike> | Complex
```

**See Also:** [`ellipticK`](ellipticK.md)
<!-- END GENERATED -->

Complete elliptic integral of the second kind `E(m)`.

## Details

- `m` — Parameter; `ellipticE(m) = E(pi/2, m)`.

## Examples

### Basic Examples

```ts
ellipticE(0.5); // => 1.3506438810476753
```

## See Also

[`ellipticCE`](ellipticCE.md) complements it.
