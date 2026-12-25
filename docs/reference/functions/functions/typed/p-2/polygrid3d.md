# polygrid3d

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/evaluation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/evaluation.ts)

**Surfaces:** functions export

**Usage**

```ts
polygrid3d(x: number, y: number, z: number, c: readonly (readonly (readonly number[])[])[]): number
polygrid3d(x: readonly number[] | Float64Array, y: readonly number[] | Float64Array, z: readonly number[] | Float64Array, c: readonly (readonly (readonly number[])[])[]): number[][][]
polygrid3d(x: CoordInput, y: CoordInput, z: CoordInput, c: readonly (readonly (readonly number[])[])[]): NestedNumberArray
polygrid3d(x: CoordInput, y: CoordInput, z: CoordInput, c: readonly (readonly (readonly number[])[])[]): NestedNumberArray
```

**See Also:** [`polygrid2d`](polygrid2d.md) · [`polyval2d`](../p-3/polyval2d.md) · [`polyval3d`](../p-3/polyval3d.md) · [`polyvalfromroots`](../p-3/polyvalfromroots.md) · [`polyvalm`](../p-3/polyvalm.md) · [`polyvalnd`](../p-3/polyvalnd.md) · [`polyvander`](../p-3/polyvander.md) · [`polyvander2d`](../p-3/polyvander2d.md)
<!-- END GENERATED -->

Evaluate a 3-D series over the Cartesian product of three coordinate lists.

## Details

- `x`, `y`, `z` — Independent coordinate lists.
- `c` — Coefficient grid.

## Examples

### Basic Examples

```ts
polygrid3d([0, 0], [0, 0], [0, 0], [[[1]]]); // => [[[1, 1], [1, 1]], [[1, 1], [1, 1]]]
```

## See Also

[[`polyval3d`](../p-3/polyval3d.md)](../p-3/polyval3d.md).
