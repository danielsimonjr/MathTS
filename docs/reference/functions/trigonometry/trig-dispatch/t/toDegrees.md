# toDegrees

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-trigonometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-trigonometry)

**Source:** [`trigonometry/src/trig-dispatch/trigonometry.ts`](https://github.com/danielsimonjr/MathTS/blob/main/trigonometry/src/trig-dispatch/trigonometry.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
toDegrees(x: number): number
toDegrees(x: Fraction): number
toDegrees(x: NumberTypedArray): Float64Array
toDegrees(x: number[]): number[]
toDegrees(x: number[][]): number[][]
toDegrees(x: readonly ElementwiseLeaf[]): unknown[]
toDegrees(x: DenseMatrix): DenseMatrix
toDegrees(x: SparseMatrix): SparseMatrix
toDegrees(x: TrigMatrix): TrigMatrix
toDegrees(x: unknown): unknown
```

**See Also:** [`acos`](../a/acos.md) · [`acosh`](../a/acosh.md) · [`acot`](../a/acot.md) · [`acsc`](../a/acsc.md) · [`asec`](../a/asec.md) · [`asin`](../a/asin.md) · [`asinh`](../a/asinh.md) · [`atan`](../a/atan.md)
<!-- END GENERATED -->

Convert radians to degrees.

## Details

- Multiplies by `180 / Math.PI`; supports `number`, `Fraction`, `Float64Array`, nested `Array`, and `Matrix` inputs.
- A `Fraction` argument is read as its numeric value.

## Examples

### Basic Examples

```ts
toDegrees(Math.PI); // => 180
toDegrees(Math.PI / 2); // => 90
```

### Properties and Relations

```ts
toDegrees(toRadians(45)) === 45; // => true
```

## See Also

[`toRadians`](toRadians.md) for the inverse conversion.
