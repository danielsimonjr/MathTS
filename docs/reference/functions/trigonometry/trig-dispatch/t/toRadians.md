# toRadians

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-trigonometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-trigonometry)

**Source:** [`trigonometry/src/trig-dispatch/trigonometry.ts`](https://github.com/danielsimonjr/MathTS/blob/main/trigonometry/src/trig-dispatch/trigonometry.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
toRadians(x: number): number
toRadians(x: Fraction): number
toRadians(x: NumberTypedArray): Float64Array
toRadians(x: number[]): number[]
toRadians(x: number[][]): number[][]
toRadians(x: readonly ElementwiseLeaf[]): unknown[]
toRadians(x: DenseMatrix): DenseMatrix
toRadians(x: SparseMatrix): SparseMatrix
toRadians(x: TrigMatrix): TrigMatrix
toRadians(x: unknown): unknown
```

**See Also:** [`acos`](../a/acos.md) · [`acosh`](../a/acosh.md) · [`acot`](../a/acot.md) · [`acsc`](../a/acsc.md) · [`asec`](../a/asec.md) · [`asin`](../a/asin.md) · [`asinh`](../a/asinh.md) · [`atan`](../a/atan.md)
<!-- END GENERATED -->

Convert degrees to radians.

## Details

- Multiplies by `Math.PI / 180`; supports `number`, `Fraction`, `Float64Array`, nested `Array`, and `Matrix` inputs.
- A `Fraction` argument is read as its numeric value.

## Examples

### Basic Examples

```ts
toRadians(180); // => 3.141592653589793
toRadians(90); // => 1.5707963267948966
```

### Properties and Relations

```ts
toRadians(180) === Math.PI; // => true
```

## See Also

[`toDegrees`](toDegrees.md) for the inverse conversion.
