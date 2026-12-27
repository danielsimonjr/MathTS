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

- `geometryTranslate(gm, displacement)` shifts every coordinate by the specified vector. Supply one finite component per dimension. The original geometry, areas and volumes are preserved.

## Examples

### Basic Examples

```ts
const g = fegeometry({ shape: 'rectangle', x: [0, 2], y: [0, 1] });
geometryArea(geometryTranslate(g, [1, 1])); // => 2
```

### Properties and Relations

Compare the first vertex before and after moving the rectangle.

```ts
const original = fegeometry({ shape: 'rectangle', x: [0, 2], y: [0, 1] });
const moved = geometryTranslate(original, [5, -1]);
moved.Vertices[0]; // => [5, -1]
original.Vertices[0]; // => [0, 0]
```

## See Also

[`geometryRotate`](geometryRotate.md) and [`geometryScale`](geometryScale.md).
