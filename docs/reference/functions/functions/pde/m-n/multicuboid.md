# multicuboid

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-geometry/multi-solids.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-geometry/multi-solids.ts)

**Surfaces:** functions export

**Usage**

```ts
multicuboid(width: number | readonly number[], depth: number | readonly number[], height: number | readonly number[], options: PDEMultiSolidOptions = {}): AnalyticGeometry
```

**See Also:** [`multicylinder`](multicylinder.md) · [`multisphere`](multisphere.md)
<!-- END GENERATED -->

Analytic 3-D geometry of stacked or nested cuboids.

## Details

- `multicuboid(width, depth, height, options?)` accepts a scalar or arrays per cuboid; the cells must share one common height or one common width×depth cross-section, and strictly nesting is required among cells of one height.
- Equal width and depth with increasing heights stack the boxes (`[1, 2]` heights give the volume `2`).
- The result is an `AnalyticGeometry` whose volume [`geometryVolume`](../g-l/geometryVolume.md) reads exactly.

## Examples

### Basic Examples

```ts
geometryVolume(multicuboid(1, 1, 1)); // => 1
geometryVolume(multicuboid(1, 1, [1, 2])); // => 2
```

## See Also

[`multicylinder`](multicylinder.md), [`multisphere`](multisphere.md), and [`extrude`](../e-f/extrude.md).
