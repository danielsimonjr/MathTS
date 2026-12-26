# besselYe

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/special/bessel.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/special/bessel.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
besselYe(args_0: Complex, args_1: Complex): Complex
besselYe(args_0: Complex, args_1: number): Complex
besselYe(args_0: bigint | BigNumber | Fraction, args_1: bigint | BigNumber | Fraction): number
besselYe(args_0: bigint | BigNumber | Fraction, args_1: number): number
besselYe(args_0: number, args_1: Complex): Complex
besselYe(args_0: number, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
besselYe(args_0: number, args_1: bigint | BigNumber | Fraction): number
besselYe(args_0: number, args_1: number): number
besselYe(...args: unknown[]): number | Complex | Float64Array<ArrayBufferLike>
```

**See Also:** [`besselI`](besselI.md) · [`besselIe`](besselIe.md) · [`besselJ`](besselJ.md) · [`besselJ0`](besselJ0.md) · [`besselJ1`](besselJ1.md) · [`besselJe`](besselJe.md) · [`besselK`](besselK.md) · [`besselKe`](besselKe.md)
<!-- END GENERATED -->

Exponentially scaled second-kind Bessel (SciPy `yve`).

## Details

- The scale factor `exp(−|Im(x)|)` reduces growth along the imaginary axis. For positive real `x` the result equals `Yᵥ(x)`.

## Examples

### Basic Examples

```ts
besselYe(0, 1); // => 0.08825696421567689
```

## See Also

[`besselY`](besselY.md).
