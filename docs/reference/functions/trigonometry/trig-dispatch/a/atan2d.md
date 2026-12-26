# atan2d

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-trigonometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-trigonometry)

**Source:** [`trigonometry/src/trig-dispatch/degree-trig.ts`](https://github.com/danielsimonjr/MathTS/blob/main/trigonometry/src/trig-dispatch/degree-trig.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
atan2d(y: number, x: number): number
atan2d(y: Float64Array, x: Float64Array | number): Float64Array
atan2d(y: number, x: Float64Array): Float64Array
atan2d(y: number[], x: number[] | number): number[]
atan2d(y: number, x: number[]): number[]
atan2d(y: number[][], x: number[][] | number): number[][]
atan2d(y: number, x: number[][]): number[][]
atan2d(y: DenseMatrix, x: DenseMatrix | number): DenseMatrix
atan2d(y: number, x: DenseMatrix): DenseMatrix
atan2d(y: SparseMatrix, x: SparseMatrix | number): SparseMatrix
atan2d(y: number, x: SparseMatrix): SparseMatrix
atan2d(y: unknown, x: unknown): unknown
```

**See Also:** [`acosd`](acosd.md) · [`acotd`](acotd.md) · [`acscd`](acscd.md) · [`asecd`](asecd.md) · [`asind`](asind.md) · [`atand`](atand.md) · [`cosd`](../c-s/cosd.md) · [`cospi`](../c-s/cospi.md)
<!-- END GENERATED -->

Four-quadrant inverse tangent in degrees (MATLAB `atan2d`).

## Details

- Returns the angle in `[-180, 180]` between the positive x-axis and the point `(x, y)`.
- Exact on the coordinate axes and diagonals: `atan2d(1, 1) === 45`, `atan2d(0, -1) === 180`, `atan2d(-0, -1) === -180`.
- Supports scalar broadcasting across `Array`, `Float64Array`, and `Matrix` inputs.

## Examples

### Basic Examples

```ts
atan2d(1, 1); // => 45
atan2d(0, -1); // => 180
atan2d(-0, -1); // => -180
```

### Scope

```ts
atan2d(1, 0); // => 90
atan2d(-1, 0); // => -90
```

### Properties and Relations

```ts
atan2d(1, 1) === atan2(1, 1) * (180 / Math.PI); // => true
```

## See Also

[`atand`](atand.md), [`atan2`](atan2.md), and [`atan2xy`](atan2xy.md) for the reversed argument order.
