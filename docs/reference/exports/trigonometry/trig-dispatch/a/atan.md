# atan

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-trigonometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-trigonometry)

**Source:** [`trigonometry/src/trig-dispatch/trigonometry.ts`](https://github.com/danielsimonjr/MathTS/blob/main/trigonometry/src/trig-dispatch/trigonometry.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
atan(a: number): number
atan(a: Complex): Complex
atan(a: BigNumber): BigNumber
atan(a: NumberTypedArray): Float64Array
atan(a: number[]): number[]
atan(a: number[][]): number[][]
atan(a: readonly ElementwiseLeaf[]): unknown[]
atan(a: DenseMatrix): DenseMatrix
atan(a: SparseMatrix): SparseMatrix
atan(a: Fraction): number
atan(a: unknown): unknown
```

**See Also:** [`acos`](acos.md) · [`acosh`](acosh.md) · [`acot`](acot.md) · [`acsc`](acsc.md) · [`asec`](asec.md) · [`asin`](asin.md) · [`asinh`](asinh.md) · [`atan2`](atan2.md)
<!-- END GENERATED -->

Inverse tangent (arc tangent) in radians.

## Details

- A real argument returns `Math.atan(x)`; a `Complex` argument returns the complex arc tangent.
- `BigNumber` arguments return the arc tangent at the configured precision.
- `Float64Array`, nested `Array`, and `Matrix` arguments apply `atan` element-wise.

## Examples

### Basic Examples

```ts
atan(0); // => 0
atan(1); // => 0.7853981633974483
```

### Scope

```ts
atan([0, 1]); // => [0, 0.7853981633974483]
```

### Properties and Relations

```ts
Math.atan(1) === atan(1); // => true
```

## See Also

[`tan`](../t/tan.md), [`atan2`](atan2.md) for the two-argument form, and the degree-based variant [`atand`](atand.md).
