# subtract

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-dispatch/add-subtract.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-dispatch/add-subtract.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
subtract(args_0: BigNumber, args_1: BigNumber): BigNumber
subtract(args_0: BigNumber, args_1: number): BigNumber
subtract(args_0: Complex, args_1: Complex): Complex
subtract(args_0: Complex, args_1: number): Complex
subtract(args_0: Float64Array<ArrayBufferLike>, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
subtract(args_0: Fraction, args_1: Fraction): Fraction
subtract(args_0: Fraction, args_1: number): Fraction
subtract(args_0: bigint, args_1: bigint): bigint
subtract(args_0: bigint, args_1: number): number
subtract(args_0: number, args_1: BigNumber): BigNumber
subtract(args_0: number, args_1: Complex): Complex
subtract(args_0: number, args_1: Fraction): Fraction
subtract(args_0: number, args_1: bigint): number
subtract(args_0: number, args_1: number): number
subtract(...args: unknown[]): unknown
```

**See Also:** [`add`](../a-l/add.md)
<!-- END GENERATED -->

Polymorphic subtraction for numbers, exact types, matrices, and collections.

## Details

- `subtract(a, b)` returns `a - b` for numbers, `bigint`, `Complex`, `Fraction`, `BigNumber`, `Unit`, and `Dual` operands.
- Two arrays or matrices subtract element-wise; a scalar and a collection broadcast.
- Unlike `add`, there is no variadic form.

## Examples

### Basic Examples

```ts
subtract(5, 2); // => 3
```

### Scope

```ts
subtract([5, 7, 4], 4); // => [1, 3, 0]
```

### Properties and Relations

```ts
subtract(1, new Complex(2, 3)).toString(); // => '-1 - 3i'
```

## See Also

[`add`](../a-l/add.md), [`unaryMinus`](../t-v/unaryMinus.md), and [`divide`](../a-l/divide.md).
