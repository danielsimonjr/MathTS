# besselY

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/special/bessel.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/special/bessel.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
besselY(args_0: number, args_1: number): number
besselY(args_0: number, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
besselY(args_0: Complex, args_1: Complex): Complex
besselY(args_0: bigint | Fraction | BigNumber, args_1: number): number
besselY(args_0: number, args_1: bigint | Fraction | BigNumber): number
besselY(args_0: bigint | Fraction | BigNumber, args_1: bigint | Fraction | BigNumber): number
besselY(args_0: number, args_1: Complex): Complex
besselY(args_0: Complex, args_1: number): Complex
```

**See Also:** [`besselI`](besselI.md) · [`besselIe`](besselIe.md) · [`besselJ`](besselJ.md) · [`besselJ0`](besselJ0.md) · [`besselJ1`](besselJ1.md) · [`besselJe`](besselJe.md) · [`besselK`](besselK.md) · [`besselKe`](besselKe.md)
<!-- END GENERATED -->

Bessel function of the second kind `Y_v(x)`.

## Details

- `v`, `x` — Order and (positive) argument.

## Examples

### Basic Examples

```ts
besselY(0, 1); // => 0.088256964215677
```

## See Also

[`besselY0`](besselY0.md) and [`besselY1`](besselY1.md), [`besselYe`](besselYe.md) scales.
