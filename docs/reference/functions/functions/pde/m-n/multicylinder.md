# multicylinder

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-geometry/multi-solids.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-geometry/multi-solids.ts)

**Surfaces:** functions export

**Usage**

```ts
multicylinder(radius: number | readonly number[], height: number | readonly number[], options: PDEMultiSolidOptions = {}): AnalyticGeometry
```

**See Also:** [`multicuboid`](multicuboid.md) · [`multisphere`](multisphere.md)
<!-- END GENERATED -->

Analytic 3-D geometry of stacked or nested cylinders.

## Details

- `multicylinder(radius, height, options?)` accepts a scalar or arrays per cylinder; the cells must all share one common height or one common radius so the set stays union-consistent, and `options` can mark cells as voids.
- Every cylinder stands on the same base plane, so equal radii with increasing heights stack concentrically (`[1, 2]` heights give the total volume `2π`).
- The result is an `AnalyticGeometry` whose volume [`geometryVolume`](../g-l/geometryVolume.md) reads exactly.

## Examples

### Basic Examples

```ts
geometryVolume(multicylinder(1, 1)); // => 3.141592653589793
geometryVolume(multicylinder(1, [1, 2])).toFixed(4); // => '6.2832'
```

### Possible Issues

```ts
let rejected = false;
try {
  multicylinder([1, 2], [1, 2]);
} catch (e) {
  rejected = e instanceof RangeError;
}
rejected; // => true
```

## See Also

[`multicuboid`](multicuboid.md), [`multisphere`](multisphere.md), and [`geometryVolume`](../g-l/geometryVolume.md).
