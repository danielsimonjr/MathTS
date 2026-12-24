# geometryIntersect

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-geometry/geometry-boolean.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-geometry/geometry-boolean.ts)

**Surfaces:** functions export

**Usage**

```ts
geometryIntersect(gm1: PDEGeometry, gm2: PDEGeometry, options: Pick<PDEBooleanOptions, 'Segments'> = {}): DiscreteGeometry
```

**See Also:** [`geometrySubtract`](geometrySubtract.md) · [`geometryUnion`](geometryUnion.md) · [`mergeCells`](../m-n/mergeCells.md)
<!-- END GENERATED -->

Boolean intersection of two geometries (MATLAB `intersect`).

## Details

- `geometryIntersect(gm1, gm2, options?)` keeps the shared area (2-D) or shared volume (3-D) of the operands; 2-D is exact, and `options.Segments` controls how finely 3-D curved surfaces triangulate (default `64`).
- The option type here is narrowed to `{ Segments }` because the 2-D intersection never carries interior boundaries.

## Examples

### Basic Examples

```ts
const a = fegeometry({ shape: 'rectangle', x: [0, 2], y: [0, 1] });
const b = fegeometry({ shape: 'rectangle', x: [1, 3], y: [0, 1] });
geometryArea(geometryIntersect(a, b)); // => 1
```

## See Also

[`geometryUnion`](geometryUnion.md) and [`geometrySubtract`](geometrySubtract.md).
