# besselK

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/special/bessel.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/special/bessel.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
besselK(args_0: Complex, args_1: Complex): Complex
besselK(args_0: Complex, args_1: Complex, args_2: number | boolean): Complex
besselK(args_0: Complex, args_1: number): Complex
besselK(args_0: Complex, args_1: number, args_2: number | boolean): Complex
besselK(args_0: bigint | BigNumber | Fraction, args_1: bigint | BigNumber | Fraction): number
besselK(args_0: bigint | BigNumber | Fraction, args_1: number): number
besselK(args_0: number, args_1: Complex): Complex
besselK(args_0: number, args_1: Complex, args_2: number | boolean): Complex
besselK(args_0: number, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
besselK(args_0: number, args_1: Float64Array<ArrayBufferLike>, args_2: number | boolean): Float64Array<ArrayBufferLike>
besselK(args_0: number, args_1: bigint | BigNumber | Fraction): number
besselK(args_0: number, args_1: number): number
besselK(args_0: number, args_1: number, args_2: number | boolean): number
besselK(...args: unknown[]): number | Complex | Float64Array<ArrayBufferLike>
```

**See Also:** [`besselI`](besselI.md) · [`besselIe`](besselIe.md) · [`besselJ`](besselJ.md) · [`besselJ0`](besselJ0.md) · [`besselJ1`](besselJ1.md) · [`besselJe`](besselJe.md) · [`besselKe`](besselKe.md) · [`besselY`](besselY.md)
<!-- END GENERATED -->

Modified Bessel function of the second kind `K_v(x)`.

## Details

- For fixed order `v`, this function decays exponentially for large positive `x`. A third argument of `true` scales the result by `exp(x)`.

## Examples

### Basic Examples

```ts
besselK(0, 1); // => 0.42102443824070834
```

## See Also

[`besselKe`](besselKe.md) scales.
