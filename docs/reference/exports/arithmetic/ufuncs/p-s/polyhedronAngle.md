# polyhedronAngle

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/ufuncs/coordinates-angles.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/ufuncs/coordinates-angles.ts)

**Surfaces:** functions export

**Usage**

```ts
polyhedronAngle(vertices: unknown, faces: unknown, mode?: 'dihedral' | 'solid'): PolyhedronEdgeAngle[] | number[]
```

**See Also:** [`angleBisector`](../a-e/angleBisector.md) · [`anglePath`](../a-e/anglePath.md) · [`anglePath3D`](../a-e/anglePath3D.md) · [`angleVector`](../a-e/angleVector.md) · [`circlePoints`](../a-e/circlePoints.md) · [`dihedralAngle`](../a-e/dihedralAngle.md) · [`eulerMatrix`](../a-e/eulerMatrix.md) · [`fromPolarCoordinates`](../f-n/fromPolarCoordinates.md)
<!-- END GENERATED -->

Edge dihedral angles or vertex solid angles of a closed polyhedron mesh.

## Details

- `polyhedronAngle(vertices, faces)` returns `{ edge, angle }` records for every edge shared by two faces.
- The `'solid'` mode returns one solid angle per vertex.
- Faces are vertex-index lists; the polyhedron needs at least four vertices and four faces.

## Examples

### Basic Examples

```ts
const v = [
  [0, 0, 0],
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];
const f = [
  [0, 2, 1],
  [0, 1, 3],
  [1, 2, 3],
  [2, 0, 3],
];
polyhedronAngle(v, f).length; // => 6
```

### Scope

```ts
const v = [
  [0, 0, 0],
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];
const f = [
  [0, 2, 1],
  [0, 1, 3],
  [1, 2, 3],
  [2, 0, 3],
];
polyhedronAngle(v, f)[0].angle; // => 1.5707963267948966
```

### Properties and Relations

```ts
const v = [
  [0, 0, 0],
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];
const f = [
  [0, 2, 1],
  [0, 1, 3],
  [1, 2, 3],
  [2, 0, 3],
];
polyhedronAngle(v, f, 'solid').length; // => 4
```

## See Also

[`dihedralAngle`](../a-e/dihedralAngle.md), [`solidAngle`](solidAngle.md), and `polyhedron`.
