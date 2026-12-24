# geometryRotate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-geometry/geometry-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-geometry/geometry-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
geometryRotate(gm: PDEGeometry, degrees: number, point1?: readonly number[], point2?: readonly number[]): PDEGeometry
```

**See Also:** [`geometryScale`](geometryScale.md) · [`geometryTranslate`](geometryTranslate.md)
<!-- END GENERATED -->

Rotates a geometry about an axis.

## Details

- `geometryRotate(gm, degrees, point1?, point2?)` rotates by the angle in degrees; with one point it rotates about that point in the XY plane, with two points about the directed axis through them.
- The input geometry is never modified; the returned geometry keeps its area and volume.

## Examples

### Basic Examples

```ts
const g = fegeometry({ shape: 'rectangle', x: [0, 2], y: [0, 1] });
geometryArea(geometryRotate(g, 90)); // => 2
```

## See Also

[`geometryScale`](geometryScale.md) and [`geometryTranslate`](geometryTranslate.md).
