# polyvalnd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/evaluation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/evaluation.ts)

**Surfaces:** functions export

**Usage**

```ts
polyvalnd(pts: readonly number[], c: NestedNumberArray): number
polyvalnd(pts: readonly CoordInput[], c: NestedNumberArray): NestedNumberArray
polyvalnd(pts: readonly CoordInput[], c: NestedNumberArray): NestedNumberArray
```

**See Also:** [`polygrid2d`](../p-2/polygrid2d.md) · [`polygrid3d`](../p-2/polygrid3d.md) · [`polyval2d`](polyval2d.md) · [`polyval3d`](polyval3d.md) · [`polyvalfromroots`](polyvalfromroots.md) · [`polyvalm`](polyvalm.md) · [`polyvander`](polyvander.md) · [`polyvander2d`](polyvander2d.md)
<!-- END GENERATED -->

Evaluate an N-D power-basis series at point coordinates.

## Details

- `c` — N-D coefficient array.
- `coords` — One coordinate per axis.

## Examples

### Basic Examples

```ts
polyvalnd([[1, 2]], [0, 1]); // => [1, 2]
```

## See Also

[[`polyval2d`](polyval2d.md)](polyval2d.md) and [[`polyval3d`](polyval3d.md)](polyval3d.md) are the low-rank cases.
