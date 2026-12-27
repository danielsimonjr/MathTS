# besselJe

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/special/bessel.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/special/bessel.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
besselJe(args_0: Complex, args_1: Complex): Complex
besselJe(args_0: Complex, args_1: number): Complex
besselJe(args_0: bigint | BigNumber | Fraction, args_1: bigint | BigNumber | Fraction): number
besselJe(args_0: bigint | BigNumber | Fraction, args_1: number): number
besselJe(args_0: number, args_1: Complex): Complex
besselJe(args_0: number, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
besselJe(args_0: number, args_1: bigint | BigNumber | Fraction): number
besselJe(args_0: number, args_1: number): number
besselJe(...args: unknown[]): number | Complex | Float64Array<ArrayBufferLike>
```

**See Also:** [`besselI`](besselI.md) · [`besselIe`](besselIe.md) · [`besselJ`](besselJ.md) · [`besselJ0`](besselJ0.md) · [`besselJ1`](besselJ1.md) · [`besselK`](besselK.md) · [`besselKe`](besselKe.md) · [`besselY`](besselY.md)
<!-- END GENERATED -->

Exponentially scaled first-kind Bessel `exp(-|Im(x)|) J_v(x)` (SciPy [`jve`](../../special/j/jve.md)).

## Details

- Scaling depends only on the imaginary component of the argument. For real `x` the scale factor is one and the result equals `Jᵥ(x)`.

## Examples

### Basic Examples

```ts
besselJe(0, 1); // => 0.7651976865579673
```

## See Also

[`besselJ`](besselJ.md).
