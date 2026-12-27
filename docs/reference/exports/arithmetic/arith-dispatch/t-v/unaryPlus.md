# unaryPlus

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-dispatch/multiply-divide-unary.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-dispatch/multiply-divide-unary.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
unaryPlus(args_0: BigNumber): BigNumber
unaryPlus(args_0: Complex): Complex
unaryPlus(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
unaryPlus(args_0: Fraction): Fraction
unaryPlus(args_0: bigint): bigint
unaryPlus(args_0: number): number
unaryPlus(args_0: string): unknown
unaryPlus(...args: unknown[]): unknown
```

**See Also:** [`abs`](../a-l/abs.md) · [`divide`](../a-l/divide.md) · [`multiply`](../m-s/multiply.md) · [`sign`](../m-s/sign.md) · [`unaryMinus`](unaryMinus.md)
<!-- END GENERATED -->

Return a numeric value unchanged or convert a non-numeric value to a number.

## Details

- `unaryPlus(x)` returns `x` for numbers, `bigint`, `Complex`, `Fraction`, `BigNumber`, and `Unit` values.
- A string is parsed as a number; a boolean becomes `1` or `0`.
- Arrays and matrices map element-wise.

## Examples

### Basic Examples

```ts
unaryPlus(3.5); // => 3.5
unaryPlus('-2.5'); // => -2.5
```

### Scope

```ts
unaryPlus([1, -2]); // => [1, -2]
```

### Properties and Relations

```ts
unaryPlus(true); // => 1
```

## See Also

[`unaryMinus`](unaryMinus.md), [`number`](../../../functions/factories/m-r/number.md), and [`add`](../a-l/add.md).
