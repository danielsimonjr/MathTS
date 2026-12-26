# square

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-dispatch/power-root.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-dispatch/power-root.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
square(args_0: BigNumber): BigNumber
square(args_0: Complex): Complex
square(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
square(args_0: Fraction): Fraction
square(args_0: bigint): bigint
square(args_0: number): number
square(...args: unknown[]): unknown
```

**See Also:** [`cbrt`](../a-l/cbrt.md) · [`cube`](../a-l/cube.md) · [`nthRoot`](nthRoot.md) · [`pow`](pow.md) · [`sqrt`](sqrt.md)
<!-- END GENERATED -->

Square a scalar or collection element.

## Details

- `square(x)` returns `x * x` for numbers, `bigint`, `Complex`, `Fraction`, `BigNumber`, `Dual`, and `Unit` inputs.
- It is scalar or element-wise, not matrix multiplication.
- Arrays and matrices map element-wise.

## Examples

### Basic Examples

```ts
square(3); // => 9
```

### Scope

```ts
square([1, 2, 3]); // => [1, 4, 9]
```

### Properties and Relations

```ts
square(5n); // => 25n
```

## See Also

[`sqrt`](sqrt.md), [`cube`](../a-l/cube.md), [`multiply`](multiply.md), and [`pow`](pow.md).
