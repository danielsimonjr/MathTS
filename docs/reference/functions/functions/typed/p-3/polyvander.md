# polyvander

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/evaluation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/evaluation.ts)

**Surfaces:** functions export

**Usage**

```ts
polyvander(x: number | readonly number[] | Float64Array, deg: number): number[][]
polyvander(x: VectorMatrix, deg: number): OutputMatrix
polyvander(x: CoordInput, deg: number): unknown[]
polyvander(x: CoordInput, deg: number): unknown[] | OutputMatrix
```

**See Also:** [`polygrid2d`](../p-2/polygrid2d.md) · [`polygrid3d`](../p-2/polygrid3d.md) · [`polyval2d`](polyval2d.md) · [`polyval3d`](polyval3d.md) · [`polyvalfromroots`](polyvalfromroots.md) · [`polyvalm`](polyvalm.md) · [`polyvalnd`](polyvalnd.md) · [`polyvander2d`](polyvander2d.md)
<!-- END GENERATED -->

Power-basis Vandermonde matrix of points to a degree.

## Details

- `x` — Points.
- `deg` — Maximum degree; column `k` is `x^k`.

## Examples

### Basic Examples

```ts
polyvander([1, 2], 2); // => [[1, 1, 1], [1, 2, 4]]
```

## See Also

[[`polyvander2d`](polyvander2d.md)](polyvander2d.md) and [[`polyvander3d`](polyvander3d.md)](polyvander3d.md) expand the product basis.
