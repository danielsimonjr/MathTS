# tan

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-trigonometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-trigonometry)

**Source:** [`trigonometry/src/trig-dispatch/trigonometry.ts`](https://github.com/danielsimonjr/MathTS/blob/main/trigonometry/src/trig-dispatch/trigonometry.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
tan(a: number): number
tan(a: Complex): Complex
tan(a: BigNumber): BigNumber
tan(a: Dual): Dual
tan(a: UnitInstance): number | Complex | BigNumber
tan(a: NumberTypedArray): Float64Array
tan(a: number[]): number[]
tan(a: number[][]): number[][]
tan(a: readonly ElementwiseLeaf[]): unknown[]
tan(a: DenseMatrix): DenseMatrix
tan(a: SparseMatrix): SparseMatrix
tan(a: Fraction): number
```

**See Also:** [`acos`](../a/acos.md) · [`acosh`](../a/acosh.md) · [`acot`](../a/acot.md) · [`acsc`](../a/acsc.md) · [`asec`](../a/asec.md) · [`asin`](../a/asin.md) · [`asinh`](../a/asinh.md) · [`atan`](../a/atan.md)
<!-- END GENERATED -->

Tangent of an angle in radians.

## Details

- `tan(x)` delegates to `Math.tan` for a `number` and to the complex tangent for a `Complex` argument.
- `BigNumber` and `Fraction` arguments return the tangent at the configured precision.
- A `Unit` argument is treated as an angle unit and converted to radians first.
- `Float64Array`, nested `Array`, and `Matrix` arguments apply `tan` element-wise and return the same shape.

## Examples

### Basic Examples

```ts
tan(0); // => 0
tan(Math.PI / 4); // => 1
```

### Scope

```ts
tan([0, 1]); // => [0, 1.5574077246549023]
```

### Properties and Relations

```ts
Math.tan(0.5) === tan(0.5); // => true
tan(-0.5) === -tan(0.5); // => true
```

## See Also

[`sin`](../c-s/sin.md), [`cos`](../c-s/cos.md), [`atan`](../a/atan.md) for the inverse, and the degree-based variant [`tand`](tand.md).
