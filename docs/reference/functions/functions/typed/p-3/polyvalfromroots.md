# polyvalfromroots

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/evaluation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/evaluation.ts)

**Surfaces:** functions export

**Usage**

```ts
polyvalfromroots(x: number, r: readonly number[] | Float64Array): number
polyvalfromroots(x: readonly number[] | Float64Array, r: readonly number[] | Float64Array): number[]
polyvalfromroots(x: PolynomialScalar | CoordInput | readonly PolynomialScalar[], r: ScalarVectorInput | readonly (readonly PolynomialScalar[])[], tensor?: boolean): number | Complex | unknown[]
polyvalfromroots(x: PolynomialScalar | CoordInput | readonly PolynomialScalar[], r: ScalarVectorInput | readonly (readonly PolynomialScalar[])[], tensor = true): number | Complex | unknown[]
```

**See Also:** [`polygrid2d`](../p-2/polygrid2d.md) · [`polygrid3d`](../p-2/polygrid3d.md) · [`polyval2d`](polyval2d.md) · [`polyval3d`](polyval3d.md) · [`polyvalm`](polyvalm.md) · [`polyvalnd`](polyvalnd.md) · [`polyvander`](polyvander.md) · [`polyvander2d`](polyvander2d.md)
<!-- END GENERATED -->

Evaluate the polynomial given by its roots: `prod(x - r_i)`.

## Details

- `x` — Evaluation points.
- `r` — Roots array.

## Examples

### Basic Examples

```ts
polyvalfromroots(2, [1, 2]); // => 0
```

## See Also

[[`polyroots`](polyroots.md)](polyroots.md) inverts the relation.
