# multisphere

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-geometry/multi-solids.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-geometry/multi-solids.ts)

**Surfaces:** functions export

**Usage**

```ts
multisphere(radius: number | readonly number[], options: PDEMultisphereOptions = {}): AnalyticGeometry
```

**See Also:** [`multicuboid`](multicuboid.md) · [`multicylinder`](multicylinder.md)
<!-- END GENERATED -->

Analytic 3-D geometry of nested spheres sharing one center.

## Details

- `multisphere(radius, options?)` accepts a scalar or an array of radii, all centered at the same origin, producing one cell per distinct radius; `options` can mark cells as voids.
- Nesting is by construction — a larger sphere fully contains a smaller one — making the pair the standard setup for a shell domain.

## Examples

### Basic Examples

```ts
geometryVolume(multisphere(1)).toFixed(4); // => '4.1888'
geometryVolume(multisphere([1, 2])).toFixed(4); // => '33.5103'
```

## See Also

[`multicylinder`](multicylinder.md) and [`multicuboid`](multicuboid.md).
