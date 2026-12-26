# sphericalShell

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/p4-shapes-winding.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/p4-shapes-winding.ts)

**Surfaces:** functions export

**Usage**

```ts
sphericalShell(center?: readonly number[], radii?: number | readonly [number, number]): SphericalShellRegion
```

**See Also:** [`solidRegionQ`](solidRegionQ.md) · [`spatialObservationRegionQ`](spatialObservationRegionQ.md) · [`sphere`](sphere.md) · [`sssTriangle`](sssTriangle.md) · [`tetrahedron`](../t-y/tetrahedron.md) · [`torus`](../t-y/torus.md) · [`triangleCenter`](../t-y/triangleCenter.md) · [`tube`](../t-y/tube.md)
<!-- END GENERATED -->

Volume between two concentric spheres (Mathematica `SphericalShell` parity).

## Details

- `sphericalShell(center, [rInner, rOuter])`; a scalar `r` is read as `[r / 2, r]` like `annulus`.
- The measure is `4 pi (rOuter^3 - rInner^3) / 3` in 3-D.

## Examples

### Basic Examples

```ts
sphericalShell([0, 0, 0], [0.5, 1]).kind; // => "sphericalShell"
```

## See Also

[`sphere`](sphere.md), [`filledTorus`](../d-f/filledTorus.md), and [`torus`](../t-y/torus.md).
