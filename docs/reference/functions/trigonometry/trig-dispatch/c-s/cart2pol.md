# cart2pol

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-trigonometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-trigonometry)

**Source:** [`trigonometry/src/trig-dispatch/coordinates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/trigonometry/src/trig-dispatch/coordinates.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
cart2pol(x: number, y: number): Polar2DCoordinates<number>
cart2pol(x: number, y: number, z: number): CylindricalCoordinates<number>
cart2pol(x: Float64Array, y: Float64Array | number): Polar2DCoordinates<Float64Array>
cart2pol(x: number, y: Float64Array): Polar2DCoordinates<Float64Array>
cart2pol(x: Float64Array | number, y: Float64Array | number, z: Float64Array | number): CylindricalCoordinates<Float64Array | number>
cart2pol(x: number[], y: number[] | number): Polar2DCoordinates<number[]>
cart2pol(x: number, y: number[]): Polar2DCoordinates<number[]>
cart2pol(x: number[] | number, y: number[] | number, z: number[] | number): CylindricalCoordinates<number[] | number>
cart2pol(x: number[][], y: number[][] | number): Polar2DCoordinates<number[][]>
cart2pol(x: number, y: number[][]): Polar2DCoordinates<number[][]>
cart2pol(x: DenseMatrix, y: DenseMatrix | number): Polar2DCoordinates<DenseMatrix>
cart2pol(x: number, y: DenseMatrix): Polar2DCoordinates<DenseMatrix>
cart2pol(x: SparseMatrix, y: SparseMatrix | number): Polar2DCoordinates<SparseMatrix>
cart2pol(x: number, y: SparseMatrix): Polar2DCoordinates<SparseMatrix>
cart2pol(x: TrigMatrix, y: TrigMatrix | number): Polar2DCoordinates<TrigMatrix>
cart2pol(x: NumericCollection, y: NumericCollection): Polar2DCoordinates<NumericCollection>
cart2pol(x: NumericCollection, y: NumericCollection, z: NumericCollection): CylindricalCoordinates<NumericCollection>
```

**See Also:** [`cart2sph`](cart2sph.md) · [`pol2cart`](pol2cart.md) · [`sph2cart`](sph2cart.md)
<!-- END GENERATED -->

Convert Cartesian to polar (`cart2pol(x, y)`) or cylindrical (`cart2pol(x, y, z)`) coordinates.

## Details

- `theta = atan2(y, x)` in `(-pi, pi]`; `rho = hypot(x, y)` (overflow-safe).
- A third argument `z` returns `{ theta, rho, z }` for cylindrical output.
- Supports scalars, `Float64Array`, nested arrays, and matrices with scalar broadcasting.

## Examples

### Basic Examples

```ts
cart2pol(1, 1).theta; // => 0.7853981633974483
cart2pol(1, 1).rho; // => 1.4142135623730951
```

### Scope

```ts
cart2pol(1, 1, 1).z; // => 1
```

## See Also

[`pol2cart`](pol2cart.md), [`cart2sph`](cart2sph.md), and [`sph2cart`](sph2cart.md).
