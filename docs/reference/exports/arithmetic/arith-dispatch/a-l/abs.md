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

`abs(x)` gives the distance of a real or complex number from zero. For an array or matrix, it gives the absolute value of each entry.

## Details

- For a real number, the result is `x` when `x` is positive and `-x` when `x` is negative. Either sign of zero gives positive zero.
- For a complex number with real part `a` and imaginary part `b`, the result is the real magnitude `sqrt(a² + b²)`.
- `bigint`, `Fraction`, `BigNumber`, and `Unit` inputs keep their type. A quantity keeps its unit.
- Arrays and matrices keep their shape. Use [`norm`](../m-s/norm.md) to measure the length of a vector as a single number.
- `Float64Array` evaluation is synchronous. Large numeric arrays may use the WebAssembly kernel.

## Examples

### Basic Examples

Find the distance from zero on the real line.

```ts
abs(-3.5); // => 3.5
abs(0); // => 0
```

Find the distance from the origin to the point `(-3, 4)` in the complex plane.

```ts
abs(new Complex(-3, 4)); // => 5
```

### Scope

Keep an integer larger than the safe range of a JavaScript `number` exact.

```ts
abs(-9007199254740993n); // => 9007199254740993n
```

The absolute value of a fraction is still a fraction.

```ts
abs(new Fraction(-3, 4)).toString(); // => '0.75'
```

Apply the operation to every entry, including entries in nested arrays.

```ts
abs([-3, 4]); // => [3, 4]
abs([
  [-1, 2],
  [0, -3],
]); // => [[1, 2], [0, 3]]
```

### Properties and Relations

The distance between two points on the real line is independent of their order.

```ts
abs(2 - 7) === abs(7 - 2); // => true
```

### Possible Issues

A missing numeric value stays `NaN`. Use `Object.is` to distinguish the two signs of zero.

```ts
Number.isNaN(abs(NaN)); // => true
Object.is(abs(-0), -0); // => false
```

## See Also

[`sign`](../m-s/sign.md), [`realAbs`](../../ufuncs/p-s/realAbs.md), [`fabs`](../../ufuncs/f-n/fabs.md), and [`norm`](../m-s/norm.md).
