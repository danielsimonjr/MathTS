# multiply

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-dispatch/multiply-divide-unary.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-dispatch/multiply-divide-unary.ts)

**Surfaces:** functions export · expression scope

**Optional dispatch:** WASM (matrix multiplication). Availability depends on the input and runtime policy.

**Usage**

```ts
multiply(args_0: BigNumber, args_1: BigNumber): BigNumber
multiply(args_0: BigNumber, args_1: number): BigNumber
multiply(args_0: Complex, args_1: Complex): Complex
multiply(args_0: Complex, args_1: number): Complex
multiply(args_0: Float64Array<ArrayBufferLike>, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
multiply(args_0: Float64Array<ArrayBufferLike>, args_1: number): Float64Array<ArrayBufferLike>
multiply(args_0: Fraction, args_1: Fraction): Fraction
multiply(args_0: Fraction, args_1: number): Fraction
multiply(args_0: bigint, args_1: bigint): bigint
multiply(args_0: bigint, args_1: number): number
multiply(args_0: number, args_1: BigNumber): BigNumber
multiply(args_0: number, args_1: Complex): Complex
multiply(args_0: number, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
multiply(args_0: number, args_1: Fraction): Fraction
multiply(args_0: number, args_1: bigint): number
multiply(args_0: number, args_1: number): number
multiply(...args: unknown[]): unknown
```

**See Also:** [`abs`](../a-l/abs.md) · [`divide`](../a-l/divide.md) · [`sign`](sign.md) · [`unaryMinus`](../t-v/unaryMinus.md) · [`unaryPlus`](../t-v/unaryPlus.md)
<!-- END GENERATED -->

Polymorphic multiplication and matrix products.

## Details

- `multiply(a, b)` returns the product for numbers, `bigint`, `Complex`, `Fraction`, `BigNumber`, `Unit`, and `Dual` operands.
- Two 2-D arrays or matrices multiply as matrices; two 1-D arrays return the scalar product.
- A scalar and a collection multiply element-wise; more than two arguments fold pairwise.

## Examples

### Basic Examples

```ts
multiply(2, 3); // => 6
```

### Scope

```ts
multiply([1, 2], [3, 4]); // => 11
multiply(2, [3, 4]); // => [6, 8]
```

### Properties and Relations

```ts
multiply(
  [
    [1, 2],
    [3, 4],
  ],
  [
    [1, 0],
    [0, 1],
  ]
); // => [[1, 2], [3, 4]]
```

## See Also

[`divide`](../a-l/divide.md), [`matmul`](matmul.md), [`dotMultiply`](../../../functions/factories/d-h/dotMultiply.md), and [`dot`](../a-l/dot.md).
