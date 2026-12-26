# unaryMinus

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-dispatch/multiply-divide-unary.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-dispatch/multiply-divide-unary.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
unaryMinus(args_0: BigNumber): BigNumber
unaryMinus(args_0: Complex): Complex
unaryMinus(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
unaryMinus(args_0: Fraction): Fraction
unaryMinus(args_0: bigint): bigint
unaryMinus(args_0: number): number
unaryMinus(...args: unknown[]): unknown
```

**See Also:** [`abs`](../a-l/abs.md) · [`divide`](../a-l/divide.md) · [`multiply`](../m-s/multiply.md) · [`sign`](../m-s/sign.md) · [`unaryPlus`](unaryPlus.md)
<!-- END GENERATED -->

Negate a value.

## Details

- `unaryMinus(x)` returns `-x` for numbers, `bigint`, `Complex`, `Fraction`, `BigNumber`, and `Dual` values.
- A `Unit` is copied with its value negated; arrays and matrices map element-wise.

## Examples

### Basic Examples

```ts
unaryMinus(3.5); // => -3.5
```

### Scope

```ts
unaryMinus([1, -2]); // => [-1, 2]
```

### Properties and Relations

```ts
unaryMinus(new Complex(1, -2)).toString(); // => '-1 + 2i'
```

## See Also

[`unaryPlus`](unaryPlus.md), [`subtract`](../m-s/subtract.md), and [`sign`](../m-s/sign.md).
