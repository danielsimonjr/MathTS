# Volume

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/vector-fields/curve-surface-integrals.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/vector-fields/curve-surface-integrals.ts)

**Surfaces:** functions export

**Usage**

```ts
Volume(region: ParametricSolid): string
Volume(region: Parameters<typeof regionVolume>[0]): number
Volume(region: ParametricSolid | Parameters<typeof regionVolume>[0]): string | number
```

**See Also:** [`Area`](../a-1/Area.md) · [`LineIntegrate`](../j-l/LineIntegrate.md) · [`NLineIntegrate`](../n-o/NLineIntegrate.md) · [`NSurfaceIntegrate`](../n-o/NSurfaceIntegrate.md) · [`SurfaceIntegrate`](../s-1/SurfaceIntegrate.md)
<!-- END GENERATED -->

The volume of a three-dimensional region or solid.

## Details

- `Volume(region)` gives a number for a region with dimension 3 (`Ball`, `Cuboid`, ...) and for a solid shape record of `volume`, and a closed form for a parametric solid `{ r, u, v, w }` with 3 coordinates.
- A symbol in a range, such as a radius, counts as positive.
- Throws a RangeError when the region does not have dimension 3.

## Examples

### Basic Examples

```ts
Volume(Ball([0, 0, 0], 1)); // => 4.188790204786391
Volume({
  r: ['r*cos(t)*sin(p)', 'r*sin(t)*sin(p)', 'r*cos(p)'],
  u: ['r', 0, 'R'],
  v: ['t', 0, '2*pi'],
  w: ['p', 0, 'pi'],
}); // => '4 * pi * R^3 / 3'
```

## See Also

[`Area`](../a-1/Area.md), [`Region`](../../../geometry/regions/r-1/Region.md), [`NSurfaceIntegrate`](../n-o/NSurfaceIntegrate.md).
