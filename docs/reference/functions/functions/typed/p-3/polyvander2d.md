# polyvander2d

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/evaluation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/evaluation.ts)

**Surfaces:** functions export

**Usage**

```ts
polyvander2d(x: number | readonly number[] | Float64Array, y: number | readonly number[] | Float64Array, deg: readonly [number, number]): number[][]
polyvander2d(x: CoordInput, y: CoordInput, deg: readonly [number, number]): unknown[]
polyvander2d(x: CoordInput, y: CoordInput, deg: readonly [number, number]): unknown[]
```

**See Also:** [`polygrid2d`](../p-2/polygrid2d.md) · [`polygrid3d`](../p-2/polygrid3d.md) · [`polyval2d`](polyval2d.md) · [`polyval3d`](polyval3d.md) · [`polyvalfromroots`](polyvalfromroots.md) · [`polyvalm`](polyvalm.md) · [`polyvalnd`](polyvalnd.md) · [`polyvander`](polyvander.md)
<!-- END GENERATED -->

2-D power-basis Vandermonde matrix with a per-axis degree pair.

## Details

- `x`, `y` — Point coordinates.
- `deg` — `[degX, degY]` degree pair.

## Examples

### Basic Examples

```ts
polyvander2d([0, 1], [0, 1], [1, 1]); // => [[1, 0, 0, 0], [1, 1, 1, 1]]
```

## See Also

[[`polyvander`](polyvander.md)](polyvander.md) is 1-D.
