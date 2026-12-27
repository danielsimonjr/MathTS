# besselJ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/special/bessel.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/special/bessel.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
besselJ(args_0: Complex, args_1: Complex): Complex
besselJ(args_0: Complex, args_1: Complex, args_2: number | boolean): Complex
besselJ(args_0: Complex, args_1: number): Complex
besselJ(args_0: Complex, args_1: number, args_2: number | boolean): Complex
besselJ(args_0: bigint | BigNumber | Fraction, args_1: bigint | BigNumber | Fraction): number
besselJ(args_0: bigint | BigNumber | Fraction, args_1: number): number
besselJ(args_0: number, args_1: Complex): Complex
besselJ(args_0: number, args_1: Complex, args_2: number | boolean): Complex
besselJ(args_0: number, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
besselJ(args_0: number, args_1: Float64Array<ArrayBufferLike>, args_2: number | boolean): Float64Array<ArrayBufferLike>
besselJ(args_0: number, args_1: bigint | BigNumber | Fraction): number
besselJ(args_0: number, args_1: number): number
besselJ(args_0: number, args_1: number, args_2: number | boolean): number
besselJ(...args: unknown[]): number | Complex | Float64Array<ArrayBufferLike>
```

**See Also:** [`besselI`](besselI.md) · [`besselIe`](besselIe.md) · [`besselJ0`](besselJ0.md) · [`besselJ1`](besselJ1.md) · [`besselJe`](besselJe.md) · [`besselK`](besselK.md) · [`besselKe`](besselKe.md) · [`besselY`](besselY.md)
<!-- END GENERATED -->

Bessel function of the first kind `J_v(x)`.

## Details

- Pass the order `v` first and the argument `x` second. A third argument of `true` multiplies the result by `exp(−|Im(x)|)`, which is one on the real axis.

## Examples

### Basic Examples

```ts
besselJ(0, 1); // => 0.7651976865579666
```

## See Also

[`besselJ0`](besselJ0.md) and [`besselJ1`](besselJ1.md) fix the order, [`besselJe`](besselJe.md) scales.
