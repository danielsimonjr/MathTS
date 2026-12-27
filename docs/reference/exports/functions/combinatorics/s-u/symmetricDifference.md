# symmetricDifference

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/list-sets.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/list-sets.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
symmetricDifference<T>(...lists: readonly (readonly T[])[]): T[]
```

**See Also:** [`subsetQ`](subsetQ.md) · [`uniqueElements`](uniqueElements.md)
<!-- END GENERATED -->

Find the elements that occur in an odd number of the given lists.

## Details

- `symmetricDifference(...lists)` returns the distinct elements present in an odd number of lists, in canonical ascending order.
- Repeats inside one list count once; calling it with no lists gives `[]`.
- Structural equality is used, so nested values and `NaN` behave consistently with the other set helpers.

## Examples

### Basic Examples

```ts
symmetricDifference([1, 2, 3], [2, 3, 4]); // => [1, 4]
symmetricDifference([1, 2, 3], [2, 4], [3, 5]); // => [1, 4, 5]
```

### Scope

```ts
symmetricDifference(); // => []
symmetricDifference([3, 1, 3]); // => [1, 3]
```

## See Also

[`uniqueElements`](uniqueElements.md) for per-list unique elements, [`disjointQ`](../c-e/disjointQ.md) for a disjointness test, and [`subsetQ`](subsetQ.md) for inclusion.
