# sierpinskiMesh

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/space-filling.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/space-filling.ts)

**Surfaces:** functions export

**Usage**

```ts
sierpinskiMesh(n: number, d?: number): DiscreteMeshRegionObject
```

**See Also:** [`mengerMesh`](../m-n/mengerMesh.md) · [`peanoCurve`](../o-p/peanoCurve.md) · [`sierpinskiCurve`](sierpinskiCurve.md)
<!-- END GENERATED -->

`n`-th Sierpinski triangle (2-D) or tetrahedron (3-D) mesh (Mathematica `SierpinskiMesh` parity).

## Details

- `d = 2`: `3^n` unit-side triangles with area `(sqrt(3) / 4) * (3 / 4)^n`; `d = 3`: `4^n` tetrahedra of side `2^-n`.
- Neighbouring cells share vertices; neighbouring triangles share vertices exactly.
- Iteration bounds: `n` up to `9` in 2-D, `7` in 3-D.

## Examples

### Basic Examples

```ts
meshCellCount(sierpinskiMesh(2)); // => [15, 27, 9]
```

## See Also

[`mengerMesh`](../m-n/mengerMesh.md), [`cantorMesh`](../c/cantorMesh.md), and [`sierpinskiCurve`](sierpinskiCurve.md).
