# besselI

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/special/bessel.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/special/bessel.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
besselI(args_0: Complex, args_1: Complex): Complex
besselI(args_0: Complex, args_1: Complex, args_2: number | boolean): Complex
besselI(args_0: Complex, args_1: number): Complex
besselI(args_0: Complex, args_1: number, args_2: number | boolean): Complex
besselI(args_0: bigint | BigNumber | Fraction, args_1: bigint | BigNumber | Fraction): number
besselI(args_0: bigint | BigNumber | Fraction, args_1: number): number
besselI(args_0: number, args_1: Complex): Complex
besselI(args_0: number, args_1: Complex, args_2: number | boolean): Complex
besselI(args_0: number, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
besselI(args_0: number, args_1: Float64Array<ArrayBufferLike>, args_2: number | boolean): Float64Array<ArrayBufferLike>
besselI(args_0: number, args_1: bigint | BigNumber | Fraction): number
besselI(args_0: number, args_1: number): number
besselI(args_0: number, args_1: number, args_2: number | boolean): number
besselI(...args: unknown[]): number | Complex | Float64Array<ArrayBufferLike>
```

**See Also:** [`besselIe`](besselIe.md) · [`besselJ`](besselJ.md) · [`besselJ0`](besselJ0.md) · [`besselJ1`](besselJ1.md) · [`besselJe`](besselJe.md) · [`besselK`](besselK.md) · [`besselKe`](besselKe.md) · [`besselY`](besselY.md)
<!-- END GENERATED -->

Modified Bessel function of the first kind `I_v(x)`.

## Details

- For fixed order `v`, this function grows exponentially along the positive real axis. A third argument of `true` scales the value by `exp(−|Re(x)|)`.

## Examples

### Basic Examples

```ts
besselI(0, 1); // => 1.2660658777520082
```

## See Also

[`besselK`](besselK.md) decays, [`besselIe`](besselIe.md) scales.
