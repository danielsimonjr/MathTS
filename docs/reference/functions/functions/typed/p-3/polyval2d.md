# polyval2d

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/evaluation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/evaluation.ts)

**Surfaces:** functions export

**Usage**

```ts
polyval2d(x: number, y: number, c: readonly (readonly number[])[]): number
polyval2d(x: CoordInput, y: CoordInput, c: readonly (readonly number[])[]): NestedNumberArray
polyval2d(x: CoordInput, y: CoordInput, c: readonly (readonly number[])[]): NestedNumberArray
```

**See Also:** [`polygrid2d`](../p-2/polygrid2d.md) · [`polygrid3d`](../p-2/polygrid3d.md) · [`polyval3d`](polyval3d.md) · [`polyvalfromroots`](polyvalfromroots.md) · [`polyvalm`](polyvalm.md) · [`polyvalnd`](polyvalnd.md) · [`polyvander`](polyvander.md) · [`polyvander2d`](polyvander2d.md)
<!-- END GENERATED -->

Evaluate a 2-D power-basis series at paired points.

## Details

- `x`, `y` — Coordinates.
- `c` — Coefficient grid `c[i][j]` over `x^i * y^j`.

## Examples

### Basic Examples

```ts
polyval2d(1, 2, [
  [1, 2],
  [3, 4],
]); // => 16
```

## See Also

[[`polygrid2d`](../p-2/polygrid2d.md)](../p-2/polygrid2d.md) ranges over grids, [[`chebval2d`](../c-2/chebval2d.md)](../c-2/chebval2d.md) is the Chebyshev twin.
