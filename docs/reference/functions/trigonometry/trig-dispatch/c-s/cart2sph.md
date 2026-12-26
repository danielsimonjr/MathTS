# cart2sph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-trigonometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-trigonometry)

**Source:** [`trigonometry/src/trig-dispatch/coordinates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/trigonometry/src/trig-dispatch/coordinates.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
cart2sph(x: number, y: number, z: number): SphericalCoordinates<number>
cart2sph(x: Float64Array, y: Float64Array | number, z: Float64Array | number): SphericalCoordinates<Float64Array>
cart2sph(x: number[], y: number[] | number, z: number[] | number): SphericalCoordinates<number[]>
cart2sph(x: number[][], y: number[][] | number, z: number[][] | number): SphericalCoordinates<number[][]>
cart2sph(x: DenseMatrix, y: DenseMatrix | number, z: DenseMatrix | number): SphericalCoordinates<DenseMatrix>
cart2sph(x: SparseMatrix, y: SparseMatrix | number, z: SparseMatrix | number): SphericalCoordinates<SparseMatrix>
cart2sph(x: NumericCollection, y: NumericCollection, z: NumericCollection): SphericalCoordinates<NumericCollection>
```

**See Also:** [`cart2pol`](cart2pol.md) · [`pol2cart`](pol2cart.md) · [`sph2cart`](sph2cart.md)
<!-- END GENERATED -->

Convert 3-D Cartesian `(x, y, z)` to spherical `{ azimuth, elevation, r }` coordinates.

## Details

- `azimuth = atan2(y, x)` in `(-pi, pi]`; `elevation = atan2(z, hypot(x, y))` in `[-pi/2, pi/2]`.
- `r = hypot(hypot(x, y), z)` is the radial distance from the origin.
- Supports scalars, `Float64Array`, nested arrays, and matrices with scalar broadcasting.

## Examples

### Basic Examples

```ts
cart2sph(1, 2, 3).azimuth; // => 1.1071487177940904
cart2sph(1, 2, 3).r; // => 3.741657386773941
```

### Scope

```ts
cart2sph(0, 0, 1).elevation; // => 1.5707963267948966
```

## See Also

[`sph2cart`](sph2cart.md), [`cart2pol`](cart2pol.md), and [`pol2cart`](pol2cart.md).
