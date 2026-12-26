# tetrahedron

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/p4-shapes-winding.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/p4-shapes-winding.ts)

**Surfaces:** functions export

**Usage**

```ts
tetrahedron(vertices?: readonly [readonly number[], readonly number[], readonly number[], readonly number[]]): TetrahedronRegion
```

**See Also:** [`solidRegionQ`](../s/solidRegionQ.md) · [`spatialObservationRegionQ`](../s/spatialObservationRegionQ.md) · [`sphere`](../s/sphere.md) · [`sphericalShell`](../s/sphericalShell.md) · [`sssTriangle`](../s/sssTriangle.md) · [`torus`](torus.md) · [`triangleCenter`](triangleCenter.md) · [`tube`](tube.md)
<!-- END GENERATED -->

Tetrahedron region (Mathematica `Tetrahedron` parity).

## Details

- `tetrahedron()` builds a regular tetrahedron centered at the origin with unit edge length and volume `√2 / 12`. Pass four vertices to define a different tetrahedron.
- The volume is one sixth of the absolute determinant of the three edge vectors from the first vertex.

## Examples

### Basic Examples

```ts
tetrahedron().measure(); // => 0.11785113019775789
tetrahedron([
  [0, 0, 0],
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
]).measure(); // => 0.16666666666666666
```

## See Also

[`pyramid`](../o-p/pyramid.md), [`Simplex`](../s/Simplex.md), and [`uniformPolyhedron`](uniformPolyhedron.md).
