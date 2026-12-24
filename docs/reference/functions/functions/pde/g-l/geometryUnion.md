# geometryUnion

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-geometry/geometry-boolean.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-geometry/geometry-boolean.ts)

**Surfaces:** functions export

**Usage**

```ts
geometryUnion(gm1: PDEGeometry, gm2: PDEGeometry, options: PDEBooleanOptions = {}): PDEGeometry
```

**See Also:** [`geometryIntersect`](geometryIntersect.md) · [`geometrySubtract`](geometrySubtract.md) · [`mergeCells`](../m-n/mergeCells.md)
<!-- END GENERATED -->

Boolean union of two geometries (MATLAB `union`).

## Details

- `geometryUnion(gm1, gm2, options?)` combines the two operands into one geometry; 2-D operations are exact (curved edges included), while 3-D operations work on triangulated surfaces where circles and spheres are replaced by inscribed polygons with `options.Segments` segments per turn (default `64`, range `8..256`).
- `options.KeepBoundaries: true` keeps the borders of the operands inside the union as faces (2-D) or cells (3-D) of their own; by default shared borders inside the union merge away.

## Examples

### Basic Examples

```ts
const a = fegeometry({ shape: 'rectangle', x: [0, 2], y: [0, 1] });
const b = fegeometry({ shape: 'rectangle', x: [1, 3], y: [0, 1] });
geometryArea(geometryUnion(a, b)); // => 3
```

## See Also

[`geometrySubtract`](geometrySubtract.md), [`geometryIntersect`](geometryIntersect.md), and [`mergeCells`](../m-n/mergeCells.md).
