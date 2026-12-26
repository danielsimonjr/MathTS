# cantorMesh

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/fractals-curves.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/fractals-curves.ts)

**Surfaces:** functions export

**Usage**

```ts
cantorMesh(n: number, d?: number): DiscreteMeshRegionObject
```

**See Also:** [`findCurvePath`](../d-f/findCurvePath.md) · [`hilbertCurve`](../g-h/hilbertCurve.md) · [`kochCurve`](../i-l/kochCurve.md)
<!-- END GENERATED -->

`n`-th Cantor set as a unit-interval mesh (Mathematica `CantorMesh` parity).

## Details

- Order `n` keeps `2^n` unit sub-intervals of the unit interval; segment cells cover them.
- `d` selects the dimension of the base set (default `1`).
- `n` and `d` are within validated integer ranges.

## Examples

### Basic Examples

```ts
meshCellCount(cantorMesh(1)); // => [4, 2]
meshCellCount(cantorMesh(2)); // => [8, 4]
```

## See Also

[`mengerMesh`](../m-n/mengerMesh.md), [`sierpinskiMesh`](../s/sierpinskiMesh.md), and [`kochCurve`](../i-l/kochCurve.md).
