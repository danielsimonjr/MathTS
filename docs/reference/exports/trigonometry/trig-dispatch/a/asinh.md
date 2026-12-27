# asinh

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-trigonometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-trigonometry)

**Source:** [`trigonometry/src/trig-dispatch/trigonometry.ts`](https://github.com/danielsimonjr/MathTS/blob/main/trigonometry/src/trig-dispatch/trigonometry.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
asinh(a: number): number
asinh(a: Complex): Complex
asinh(a: BigNumber): BigNumber
asinh(a: NumberTypedArray): Float64Array
asinh(a: number[]): number[]
asinh(a: number[][]): number[][]
asinh(a: readonly ElementwiseLeaf[]): unknown[]
asinh(a: DenseMatrix): DenseMatrix
asinh(a: SparseMatrix): SparseMatrix
asinh(a: Fraction): number
asinh(a: unknown): unknown
```

**See Also:** [`acos`](acos.md) · [`acosh`](acosh.md) · [`acot`](acot.md) · [`acsc`](acsc.md) · [`asec`](asec.md) · [`asin`](asin.md) · [`atan`](atan.md) · [`atan2`](atan2.md)
<!-- END GENERATED -->

Inverse hyperbolic sine in radians.

## Details

- A real argument returns `Math.asinh(x)`; a `Complex` argument returns the complex inverse hyperbolic sine.
- `BigNumber` arguments return the value at the configured precision.
- `Float64Array`, nested `Array`, and `Matrix` arguments apply `asinh` element-wise.

## Examples

### Basic Examples

```ts
asinh(0); // => 0
asinh(1); // => 0.881373587019543
```

### Properties and Relations

```ts
Math.asinh(1) === asinh(1); // => true
```

## See Also

[`acosh`](acosh.md), [`atanh`](atanh.md), and [`sinh`](../../../arithmetic/arith-dispatch/m-s/sinh.md) through the [`gudermannian`](../c-s/gudermannian.md) family.
