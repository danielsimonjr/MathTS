# polyval3d

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/evaluation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/evaluation.ts)

**Surfaces:** functions export

**Usage**

```ts
polyval3d(x: number, y: number, z: number, c: readonly (readonly (readonly number[])[])[]): number
polyval3d(x: CoordInput, y: CoordInput, z: CoordInput, c: readonly (readonly (readonly number[])[])[]): NestedNumberArray
polyval3d(x: CoordInput, y: CoordInput, z: CoordInput, c: readonly (readonly (readonly number[])[])[]): NestedNumberArray
```

**See Also:** [`polygrid2d`](../p-2/polygrid2d.md) · [`polygrid3d`](../p-2/polygrid3d.md) · [`polyval2d`](polyval2d.md) · [`polyvalfromroots`](polyvalfromroots.md) · [`polyvalm`](polyvalm.md) · [`polyvalnd`](polyvalnd.md) · [`polyvander`](polyvander.md) · [`polyvander2d`](polyvander2d.md)
<!-- END GENERATED -->

Evaluate a 3-D power-basis series at paired points.

## Details

- `x`, `y`, `z` — Coordinates.
- `c` — Coefficient grid over the three bases.

## Examples

### Basic Examples

```ts
polyval3d(1, 1, 1, [[[1]]]); // => 1
```

## See Also

[[`polygrid3d`](../p-2/polygrid3d.md)](../p-2/polygrid3d.md) ranges over grids.
