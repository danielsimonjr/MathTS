# order

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/sorting-sets/rows-mathcad.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/sorting-sets/rows-mathcad.ts)

**Surfaces:** functions export

**Usage**

```ts
order(v: SortableInput, options?: MathcadIndexOptions): number[]
```

**See Also:** [`csort`](../c-4/csort.md) · [`issorted`](../i-2/issorted.md) · [`issortedrows`](../i-2/issortedrows.md) · [`reverse`](../r-1/reverse.md) · [`rsort`](../r-2/rsort.md) · [`sortrows`](../s-2/sortrows.md)
<!-- END GENERATED -->

Index permutation that sorts a vector ascending.

## Details

- `a` — 1-D vector.

## Examples

### Basic Examples

```ts
order([3, 1, 2]); // => [1, 2, 0]
```

## See Also

[`sortArray`](../s-2/sortArray.md) sorts the values.
