# besselY0

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/special/bessel.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/special/bessel.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
besselY0(args_0: number): number
besselY0(args_0: bigint): number
besselY0(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
besselY0(args_0: Complex): Complex
besselY0(args_0: Fraction): number
besselY0(args_0: BigNumber): number
besselY0(...args: unknown[]): number | Float64Array<ArrayBufferLike> | Complex
```

**See Also:** [`besselI`](besselI.md) · [`besselIe`](besselIe.md) · [`besselJ`](besselJ.md) · [`besselJ0`](besselJ0.md) · [`besselJ1`](besselJ1.md) · [`besselJe`](besselJe.md) · [`besselK`](besselK.md) · [`besselKe`](besselKe.md)
<!-- END GENERATED -->

Bessel `Y_0(x)`.

## Details

- The order-zero solution of Bessel’s equation has a logarithmic singularity at the origin. Use positive arguments for real finite values.

## Examples

### Basic Examples

```ts
besselY0(1); // => 0.088256964215677
```

## See Also

[`besselY`](besselY.md).
