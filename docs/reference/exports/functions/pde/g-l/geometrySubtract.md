# geometrySubtract

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-geometry/geometry-boolean.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-geometry/geometry-boolean.ts)

**Surfaces:** functions export

**Usage**

```ts
geometrySubtract(gm1: PDEGeometry, gm2: PDEGeometry, options: Pick<PDEBooleanOptions, 'Segments'> = {}): PDEGeometry
```

**See Also:** [`geometryIntersect`](geometryIntersect.md) · [`geometryUnion`](geometryUnion.md) · [`mergeCells`](../m-n/mergeCells.md)
<!-- END GENERATED -->

Boolean difference of two geometries (MATLAB `subtract`).

## Details

- `geometrySubtract(gm1, gm2, options?)` removes `gm2` from `gm1`; 2-D is exact, 3-D triangulates curved surfaces with `options.Segments` (default `64`) segments per turn.
- `geometryIntersect` is the shared-area counterpart, and a subtract-union round trip restores the operand areas.

## Examples

### Basic Examples

```ts
const a = fegeometry({ shape: 'rectangle', x: [0, 2], y: [0, 1] });
const b = fegeometry({ shape: 'rectangle', x: [1, 3], y: [0, 1] });
geometryArea(geometrySubtract(a, b)); // => 1
```

## See Also

[`geometryUnion`](geometryUnion.md) and [`geometryIntersect`](geometryIntersect.md).
