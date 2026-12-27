# besselY

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/special/bessel.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/special/bessel.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
besselY(args_0: Complex, args_1: Complex): Complex
besselY(args_0: Complex, args_1: Complex, args_2: number | boolean): Complex
besselY(args_0: Complex, args_1: number): Complex
besselY(args_0: Complex, args_1: number, args_2: number | boolean): Complex
besselY(args_0: bigint | BigNumber | Fraction, args_1: bigint | BigNumber | Fraction): number
besselY(args_0: bigint | BigNumber | Fraction, args_1: number): number
besselY(args_0: number, args_1: Complex): Complex
besselY(args_0: number, args_1: Complex, args_2: number | boolean): Complex
besselY(args_0: number, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
besselY(args_0: number, args_1: Float64Array<ArrayBufferLike>, args_2: number | boolean): Float64Array<ArrayBufferLike>
besselY(args_0: number, args_1: bigint | BigNumber | Fraction): number
besselY(args_0: number, args_1: number): number
besselY(args_0: number, args_1: number, args_2: number | boolean): number
besselY(...args: unknown[]): number | Complex | Float64Array<ArrayBufferLike>
```

**See Also:** [`besselI`](besselI.md) · [`besselIe`](besselIe.md) · [`besselJ`](besselJ.md) · [`besselJ0`](besselJ0.md) · [`besselJ1`](besselJ1.md) · [`besselJe`](besselJe.md) · [`besselK`](besselK.md) · [`besselKe`](besselKe.md)
<!-- END GENERATED -->

Bessel function of the second kind `Y_v(x)`.

## Details

- Supply the order `v` and argument `x`. A third argument of `true` scales by `exp(−|Im(x)|)` to limit growth away from the real axis.

## Examples

### Basic Examples

```ts
besselY(0, 1); // => 0.088256964215677
```

## See Also

[`besselY0`](besselY0.md) and [`besselY1`](besselY1.md), [`besselYe`](besselYe.md) scales.
