# sph2cart

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-trigonometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-trigonometry)

**Source:** [`trigonometry/src/trig-dispatch/coordinates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/trigonometry/src/trig-dispatch/coordinates.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
sph2cart(azimuth: number, elevation: number, r: number): Cartesian3DCoordinates<number>
sph2cart(azimuth: Float64Array, elevation: Float64Array | number, r: Float64Array | number): Cartesian3DCoordinates<Float64Array>
sph2cart(azimuth: number[], elevation: number[] | number, r: number[] | number): Cartesian3DCoordinates<number[]>
sph2cart(azimuth: number[][], elevation: number[][] | number, r: number[][] | number): Cartesian3DCoordinates<number[][]>
sph2cart(azimuth: DenseMatrix, elevation: DenseMatrix | number, r: DenseMatrix | number): Cartesian3DCoordinates<DenseMatrix>
sph2cart(azimuth: SparseMatrix, elevation: SparseMatrix | number, r: SparseMatrix | number): Cartesian3DCoordinates<SparseMatrix>
sph2cart(azimuth: NumericCollection, elevation: NumericCollection, r: NumericCollection): Cartesian3DCoordinates<NumericCollection>
```

**See Also:** [`cart2pol`](cart2pol.md) · [`cart2sph`](cart2sph.md) · [`pol2cart`](pol2cart.md)
<!-- END GENERATED -->

Convert 3-D spherical `(azimuth, elevation, r)` to Cartesian `{ x, y, z }` coordinates.

## Details

- `x = r * cos(elevation) * cos(azimuth)`, `y = r * cos(elevation) * sin(azimuth)`, `z = r * sin(elevation)`.
- Supports scalars, `Float64Array`, nested arrays, and matrices with scalar broadcasting.

## Examples

### Basic Examples

```ts
sph2cart(0, 0, 1).x; // => 1
sph2cart(0, Math.PI / 2, 1).z; // => 1
```

### Scope

```ts
sph2cart(0, 0, 2).x; // => 2
```

## See Also

[`cart2sph`](cart2sph.md), [`pol2cart`](pol2cart.md), and [`cart2pol`](cart2pol.md).
