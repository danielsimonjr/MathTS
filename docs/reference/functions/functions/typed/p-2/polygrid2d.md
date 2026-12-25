# polygrid2d

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/evaluation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/evaluation.ts)

**Surfaces:** functions export

**Usage**

```ts
polygrid2d(x: number, y: number, c: readonly (readonly number[])[]): number
polygrid2d(x: readonly number[] | Float64Array, y: readonly number[] | Float64Array, c: readonly (readonly number[])[]): number[][]
polygrid2d(x: CoordInput, y: CoordInput, c: readonly (readonly number[])[]): NestedNumberArray
polygrid2d(x: CoordInput, y: CoordInput, c: readonly (readonly number[])[]): NestedNumberArray
```

**See Also:** [`polygrid3d`](polygrid3d.md) · [`polyval2d`](../p-3/polyval2d.md) · [`polyval3d`](../p-3/polyval3d.md) · [`polyvalfromroots`](../p-3/polyvalfromroots.md) · [`polyvalm`](../p-3/polyvalm.md) · [`polyvalnd`](../p-3/polyvalnd.md) · [`polyvander`](../p-3/polyvander.md) · [`polyvander2d`](../p-3/polyvander2d.md)
<!-- END GENERATED -->

Evaluate a 2-D series over the Cartesian product of two coordinate lists.

## Details

- `x`, `y` — Independent coordinate lists.
- `c` — Coefficient grid.

## Examples

### Basic Examples

```ts
polygrid2d([0, 1], [0, 1], [[1]]); // => [[1, 1], [1, 1]]
```

## See Also

[[`polyval2d`](../p-3/polyval2d.md)](../p-3/polyval2d.md) evaluates paired points.
