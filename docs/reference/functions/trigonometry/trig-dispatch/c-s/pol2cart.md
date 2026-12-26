# pol2cart

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-trigonometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-trigonometry)

**Source:** [`trigonometry/src/trig-dispatch/coordinates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/trigonometry/src/trig-dispatch/coordinates.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
pol2cart(theta: number, rho: number): Cartesian2DCoordinates<number>
pol2cart(theta: number, rho: number, z: number): Cartesian3DCoordinates<number>
pol2cart(theta: Float64Array, rho: Float64Array | number): Cartesian2DCoordinates<Float64Array>
pol2cart(theta: number, rho: Float64Array): Cartesian2DCoordinates<Float64Array>
pol2cart(theta: Float64Array | number, rho: Float64Array | number, z: Float64Array | number): Cartesian3DCoordinates<Float64Array | number>
pol2cart(theta: number[], rho: number[] | number): Cartesian2DCoordinates<number[]>
pol2cart(theta: number, rho: number[]): Cartesian2DCoordinates<number[]>
pol2cart(theta: number[] | number, rho: number[] | number, z: number[] | number): Cartesian3DCoordinates<number[] | number>
pol2cart(theta: number[][], rho: number[][] | number): Cartesian2DCoordinates<number[][]>
pol2cart(theta: number, rho: number[][]): Cartesian2DCoordinates<number[][]>
pol2cart(theta: DenseMatrix, rho: DenseMatrix | number): Cartesian2DCoordinates<DenseMatrix>
pol2cart(theta: number, rho: DenseMatrix): Cartesian2DCoordinates<DenseMatrix>
pol2cart(theta: SparseMatrix, rho: SparseMatrix | number): Cartesian2DCoordinates<SparseMatrix>
pol2cart(theta: number, rho: SparseMatrix): Cartesian2DCoordinates<SparseMatrix>
pol2cart(theta: TrigMatrix, rho: TrigMatrix | number): Cartesian2DCoordinates<TrigMatrix>
pol2cart(theta: NumericCollection, rho: NumericCollection): Cartesian2DCoordinates<NumericCollection>
pol2cart(theta: NumericCollection, rho: NumericCollection, z: NumericCollection): Cartesian3DCoordinates<NumericCollection>
```

**See Also:** [`cart2pol`](cart2pol.md) · [`cart2sph`](cart2sph.md) · [`sph2cart`](sph2cart.md)
<!-- END GENERATED -->

Convert polar (`pol2cart(theta, rho)`) or cylindrical (`pol2cart(theta, rho, z)`) coordinates to Cartesian.

## Details

- `x = rho * cos(theta)`, `y = rho * sin(theta)`; a third argument `z` is preserved for cylindrical output.
- Supports scalars, `Float64Array`, nested arrays, and matrices with scalar broadcasting.

## Examples

### Basic Examples

```ts
pol2cart(Math.PI / 2, 1).y; // => 1
pol2cart(0, 1).x; // => 1
```

### Possible Issues

```ts
pol2cart(Math.PI / 2, 1).x; // => 6.123233995736766e-17
```

## See Also

[`cart2pol`](cart2pol.md), [`sph2cart`](sph2cart.md), and [`cart2sph`](cart2sph.md).
