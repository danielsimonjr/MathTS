# isin

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/sorting-sets/sets.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/sorting-sets/sets.ts)

**Surfaces:** functions export

**Usage**

```ts
isin(element: SortableOrScalarInput, testElements: SortableOrScalarInput, options?: IsinOptions): NestedValues<boolean>
```

**See Also:** [`intersect1d`](../i-1/intersect1d.md) · [`intersectSet`](../i-1/intersectSet.md) · [`ismember`](ismember.md) · [`ismembertol`](ismembertol.md) · [`setdiff`](../s-1/setdiff.md) · [`setxor`](../s-1/setxor.md) · [`union`](../u-v/union.md) · [`union1d`](../u-v/union1d.md)
<!-- END GENERATED -->

Element-wise membership test of `values` in a reference set (`numpy.isin`).

## Details

- `values` — Values tested.
- `test` — Reference elements.

## Examples

### Basic Examples

```ts
isin([1, 5], [1, 2, 3]); // => [true, false]
```

## See Also

[[`ismember`](ismember.md)](ismember.md) is the MATLAB-spelled form.
