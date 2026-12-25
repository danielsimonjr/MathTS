# polyvander3d

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/evaluation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/evaluation.ts)

**Surfaces:** functions export

**Usage**

```ts
polyvander3d(x: number | readonly number[] | Float64Array, y: number | readonly number[] | Float64Array, z: number | readonly number[] | Float64Array, deg: readonly [number, number, number]): number[][]
polyvander3d(x: CoordInput, y: CoordInput, z: CoordInput, deg: readonly [number, number, number]): unknown[]
polyvander3d(x: CoordInput, y: CoordInput, z: CoordInput, deg: readonly [number, number, number]): unknown[]
```

**See Also:** [`polygrid2d`](../p-2/polygrid2d.md) · [`polygrid3d`](../p-2/polygrid3d.md) · [`polyval2d`](polyval2d.md) · [`polyval3d`](polyval3d.md) · [`polyvalfromroots`](polyvalfromroots.md) · [`polyvalm`](polyvalm.md) · [`polyvalnd`](polyvalnd.md) · [`polyvander`](polyvander.md)
<!-- END GENERATED -->

3-D power-basis Vandermonde matrix with a per-axis degree triple.

## Details

- `x`, `y`, `z` — Point coordinates.
- `deg` — `[degX, degY, degZ]` degree triple.

## Examples

### Basic Examples

```ts
polyvander3d([0], [0], [0], [0, 0, 0]); // => [[1]]
```

## See Also

[[`polyvander2d`](polyvander2d.md)](polyvander2d.md).
