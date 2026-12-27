# besselY1

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/special/bessel.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/special/bessel.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
besselY1(args_0: number): number
besselY1(args_0: bigint): number
besselY1(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
besselY1(args_0: Complex): Complex
besselY1(args_0: Fraction): number
besselY1(args_0: BigNumber): number
besselY1(...args: unknown[]): number | Float64Array<ArrayBufferLike> | Complex
```

**See Also:** [`besselI`](besselI.md) · [`besselIe`](besselIe.md) · [`besselJ`](besselJ.md) · [`besselJ0`](besselJ0.md) · [`besselJ1`](besselJ1.md) · [`besselJe`](besselJe.md) · [`besselK`](besselK.md) · [`besselKe`](besselKe.md)
<!-- END GENERATED -->

Bessel `Y_1(x)`.

## Details

- For small positive `x`, the leading term is `−2/(πx)`. The function is singular at the origin.

## Examples

### Basic Examples

```ts
besselY1(1); // => -0.7812128213002888
```

## See Also

[`besselY0`](besselY0.md).
