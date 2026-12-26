# revolve

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-geometry/revolve.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-geometry/revolve.ts)

**Surfaces:** functions export

**Usage**

```ts
revolve(gm: PDEGeometry, degrees = 360, axis: ReadonlyArray<readonly number[]> = [ [0, 0], [0, 1], ]): PDEGeometry
```

<!-- END GENERATED -->

Sweeps a 2-D geometry around an axis into a 3-D solid.

## Details

- `revolve(gm, degrees?, axis?)` sweeps the 2-D faces about a 3-D axis line by `degrees` (default `360`); the axis is a two-point line `[[x0, y0, z0], [x1, y1, z1]]` (default the y-axis).
- The axis must not cross the geometry — a sweep area that would self-intersect throws `revolve: the axis must not cross the geometry`; choose an axis outside the region.
- Revolving a unit circle about an offset vertical axis at distance `2` gives the torus volume `4π²·1·1 ≈ 39.4784`.

## Examples

### Basic Examples

```ts
const g = fegeometry({ shape: 'circle', radius: 1 });
const r = revolve(g, undefined, [
  [2, 0],
  [2, 1],
]);
geometryVolume(r).toFixed(4); // => '39.4784'
```

### Possible Issues

```ts
const g = fegeometry({ shape: 'circle', radius: 1 });
let rejected = false;
try {
  revolve(g);
} catch (e) {
  rejected = e instanceof RangeError;
}
rejected; // => true
```

## See Also

[`extrude`](../e-f/extrude.md) lifts in `z` instead, and [`geometryVolume`](../g-l/geometryVolume.md) measures the sweep.
