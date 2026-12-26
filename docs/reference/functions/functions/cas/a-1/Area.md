# Area

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/vector-fields/curve-surface-integrals.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/vector-fields/curve-surface-integrals.ts)

**Surfaces:** functions export

**Usage**

```ts
Area(region: ParametricSurface): string
Area(region: RegionObject | Shape): number
Area(region: ParametricSurface | RegionObject | Shape): string | number
```

**See Also:** [`LineIntegrate`](../j-l/LineIntegrate.md) · [`NLineIntegrate`](../n-o/NLineIntegrate.md) · [`NSurfaceIntegrate`](../n-o/NSurfaceIntegrate.md) · [`SurfaceIntegrate`](../s-1/SurfaceIntegrate.md) · [`Volume`](../t-z/Volume.md)
<!-- END GENERATED -->

The area of a two-dimensional region or of a parametric surface.

## Details

- `Area(region)` gives a number for a region with dimension 2 (`Disk`, `Polygon`, ...) and for a shape record of `area`, and a closed form for a parametric surface `{ r, u, v }` with 2 or more coordinates.
- A symbol in a range, such as a radius, counts as positive.
- Throws a RangeError when the region does not have dimension 2.

## Examples

### Basic Examples

```ts
Area(Disk([0, 0], 2)); // => 12.566370614359172
Area({ r: ['r*cos(t)', 'r*sin(t)'], u: ['r', 0, 'R'], v: ['t', 0, '2*pi'] }); // => 'pi * R^2'
```

### Properties and Relations

```ts
Area(
  Polygon([
    [0, 0],
    [4, 0],
    [4, 3],
  ])
); // => 6
```

## See Also

[`Volume`](../t-z/Volume.md) measures three-dimensional regions and solids, and [`Region`](../../../geometry/regions/r-1/Region.md) builds regions of any dimension.
