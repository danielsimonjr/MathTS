# geometryTranslate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-geometry/geometry-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-geometry/geometry-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
geometryTranslate(gm: PDEGeometry, displacement: readonly number[]): PDEGeometry
```

**See Also:** [`geometryRotate`](geometryRotate.md) · [`geometryScale`](geometryScale.md)
<!-- END GENERATED -->

Translates a geometry by a displacement vector.

## Details

- `geometryTranslate(gm, displacement)` shifts every coordinate by the vector (2 or 3 components); the input is never modified and areas and volumes are preserved.

## Examples

### Basic Examples

```ts
const g = fegeometry({ shape: 'rectangle', x: [0, 2], y: [0, 1] });
geometryArea(geometryTranslate(g, [1, 1])); // => 2
```

## See Also

[`geometryRotate`](geometryRotate.md) and [`geometryScale`](geometryScale.md).
