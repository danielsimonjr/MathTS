# abs

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-dispatch/multiply-divide-unary.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-dispatch/multiply-divide-unary.ts)

**Surfaces:** functions export · expression scope

**Optional dispatch:** WASM (`array_abs_ptr`). Availability depends on the input and runtime policy.

**Usage**

```ts
abs(a: number): number
abs(a: bigint): bigint
abs(a: Complex): number
abs(a: Fraction): Fraction
abs(a: BigNumber): BigNumber
abs(a: Dual): Dual
abs(a: UnitInstance): UnitInstance
abs(a: NumberTypedArray): Float64Array
abs(a: number[]): number[]
abs(a: number[][]): number[][]
abs(a: readonly ElementwiseLeaf[]): unknown[]
abs(a: DenseMatrix): DenseMatrix
abs(a: SparseMatrix): SparseMatrix
```

**See Also:** [`divide`](divide.md) · [`multiply`](../m-s/multiply.md) · [`sign`](../m-s/sign.md) · [`unaryMinus`](../t-v/unaryMinus.md) · [`unaryPlus`](../t-v/unaryPlus.md)
<!-- END GENERATED -->

Absolute value or complex magnitude.

## Details

- `abs(x)` returns `|x|` for numbers and `bigint`; a `Complex` returns the scalar magnitude `sqrt(re^2 + im^2)`.
- `Fraction`, `BigNumber`, and `Unit` inputs keep their type.
- `Float64Array`, arrays, and matrices map element-wise; large numeric arrays may use the WASM kernel.

## Examples

### Basic Examples

```ts
abs(-3.5); // => 3.5
abs(new Complex(3, 4)); // => 5
```

### Scope

```ts
abs([-1, 2]); // => [1, 2]
```

### Properties and Relations

```ts
abs(new Fraction(-3, 4)).toString(); // => '0.75'
```

## See Also

[`sign`](../m-s/sign.md), [`realAbs`](../../ufuncs/p-s/realAbs.md), [`fabs`](../../ufuncs/f-n/fabs.md), and [`norm`](../m-s/norm.md).
