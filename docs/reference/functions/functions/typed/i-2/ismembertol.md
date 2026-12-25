# ismembertol

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/sorting-sets/sets.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/sorting-sets/sets.ts)

**Surfaces:** functions export

**Usage**

```ts
ismembertol(a: SortableOrScalarInput, b: SortableOrScalarInput, tolOrOptions?: number | IsmembertolOptions, options?: IsmembertolOptions): NestedValues<boolean> | IsmembertolResult
```

**See Also:** [`intersect1d`](../i-1/intersect1d.md) · [`intersectSet`](../i-1/intersectSet.md) · [`isin`](isin.md) · [`ismember`](ismember.md) · [`setdiff`](../s-1/setdiff.md) · [`setxor`](../s-1/setxor.md) · [`union`](../u-v/union.md) · [`union1d`](../u-v/union1d.md)
<!-- END GENERATED -->

Membership test within a tolerance (MATLAB [`ismembertol`](ismembertol.md)).

## Details

- `values`, `test` — Tested and reference values.
- `tol` — Comparison tolerance.

## Examples

### Basic Examples

```ts
ismembertol([1, 1.1], [1], 0.01); // => [true, false]
```

## See Also

[[`ismember`](ismember.md)](ismember.md) is exact.
