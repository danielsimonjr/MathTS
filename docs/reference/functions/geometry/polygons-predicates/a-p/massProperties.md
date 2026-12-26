# massProperties

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/polygons-predicates/mass-properties.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/polygons-predicates/mass-properties.ts)

**Surfaces:** functions export

**Usage**

```ts
massProperties(shape: MassPropertyShape & { type: 'sphere' | 'box' | 'capsule' | 'convexPolyhedron'; }, density?: number): MassProperties3D
massProperties(shape: MassPropertyShape & { type: 'circle' | 'rectangle' | 'capsule2d' | 'polygon'; }, density?: number): MassProperties2D
massProperties(shape: MassPropertyShape, density?: number): MassProperties3D | MassProperties2D
```

<!-- END GENERATED -->

Mass properties (volume, mass, centroid, inertia) of solids and plane figures.

## Details

- `massProperties(shape, density?)` takes one shape descriptor of `MASS_PROPERTY_SHAPES`: 3-D `sphere` (radius), `box` (halfExtents), `capsule` (radius, halfHeight along local +Y), `convexPolyhedron` (vertices, optional faces — the convex hull is used when faces are omitted); 2-D `circle`, `rectangle` (halfExtents), `capsule2d`, `polygon` (vertices).
- Returns `{ dims, volume, mass, centroid, inertia }`: `volume` is area in 2-D (`dims: 2`), `mass = density · volume` (default density 1), and 3-D `inertia` is the 3x3 tensor about the centroid in the shape frame while 2-D `inertia` is the polar moment.
- Polyhedra use the exact covariance fan (Tonon) method; polygons use exact shoelace sums — no sampling anywhere.
- Parameters are validated against their shape row: a missing or wrongly sized field throws.

## Examples

### Basic Examples

```ts
massProperties({ type: 'sphere', radius: 2 }).volume; // => 33.510321638291124
massProperties({ type: 'box', halfExtents: [1, 2, 3] }).volume; // => 48
```

### Scope

```ts
massProperties({ type: 'box', halfExtents: [1, 2, 3] }).inertia; // => [[208, 0, 0], [0, 160, 0], [0, 0, 80]]
massProperties({
  type: 'polygon',
  vertices: [
    [0, 0],
    [4, 0],
    [4, 3],
    [0, 3],
  ],
}); // => { dims: 2, volume: 12, mass: 12, centroid: [2, 1.5], inertia: 25 }
```

### Properties and Relations

The density scales the mass only:

```ts
massProperties({ type: 'circle', radius: 1 }, 2).mass; // => 6.283185307179586
```

## See Also

[`centroid`](../../shapes/a-n/centroid.md) and [`polygonArea`](../../shapes/p-x/polygonArea.md) (shapes) cover the polygon pieces alone; [`parallelAxis`](../../transforms/a-p/parallelAxis.md) and [`rotateTensor`](../../transforms/q-t/rotateTensor.md) (transforms) move the inertia tensor.
