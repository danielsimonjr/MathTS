# geometryScale

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-geometry/geometry-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-geometry/geometry-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
geometryScale(gm: PDEGeometry, factors: number | readonly number[], refPoint?: readonly number[]): PDEGeometry
```

**See Also:** [`geometryRotate`](geometryRotate.md) · [`geometryTranslate`](geometryTranslate.md)
<!-- END GENERATED -->

Scales a geometry by constant factors.

## Details

- `geometryScale(gm, factors, refPoint?)` scales coordinates by a factor or one factor per axis, optionally about a reference point (default the origin); the input is never modified.
- An isotropic factor `f` multiplies areas by `f²` and volumes by `f³`, which [`geometryArea`](geometryArea.md) measures.

## Examples

### Basic Examples

```ts
const g = fegeometry({ shape: 'rectangle', x: [0, 2], y: [0, 1] });
geometryArea(geometryScale(g, 2)); // => 8
```

## See Also

[`geometryRotate`](geometryRotate.md) and [`geometryTranslate`](geometryTranslate.md).
