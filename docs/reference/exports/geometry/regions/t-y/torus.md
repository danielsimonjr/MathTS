# torus

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/p4-shapes-winding.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/p4-shapes-winding.ts)

**Surfaces:** functions export

**Usage**

```ts
torus(center?: readonly number[], radii?: number | readonly [number, number]): TorusSurfaceRegion
```

**See Also:** [`solidRegionQ`](../s/solidRegionQ.md) · [`spatialObservationRegionQ`](../s/spatialObservationRegionQ.md) · [`sphere`](../s/sphere.md) · [`sphericalShell`](../s/sphericalShell.md) · [`sssTriangle`](../s/sssTriangle.md) · [`tetrahedron`](tetrahedron.md) · [`triangleCenter`](triangleCenter.md) · [`tube`](tube.md)
<!-- END GENERATED -->

Torus surface (Mathematica `Torus` parity, spec family).

## Details

- `torus(center, [rInner, rOuter])` fixes the major ring `R = (rInner + rOuter) / 2` and tube radius `r = (rOuter - rInner) / 2`; both are readable as `majorRadius` and `minorRadius`.
- The surface measure integrates the tube sweep exactly.

## Examples

### Basic Examples

```ts
torus([0, 0, 0], [0.5, 1]).measure(); // => 7.4022033008170185
```

## See Also

[`filledTorus`](../d-f/filledTorus.md), [`sphere`](../s/sphere.md), and [`sphericalShell`](../s/sphericalShell.md).
