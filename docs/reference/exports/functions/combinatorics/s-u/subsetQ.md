# subsetQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/list-sets.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/list-sets.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
subsetQ<T>(list1: readonly T[], list2: readonly T[], test?: (a: T, b: T) => boolean): boolean
```

**See Also:** [`symmetricDifference`](symmetricDifference.md) · [`uniqueElements`](uniqueElements.md)
<!-- END GENERATED -->

Test whether one list contains every element of another.

## Details

- `subsetQ(list1, list2)` is true when every element of `list2` occurs in `list1`; the superset comes first, as in Wolfram.
- Repeats do not matter, so `[1, 2, 3]` contains `[3, 1, 1]`.
- An optional equality predicate supports case-insensitive or otherwise custom comparisons.

## Examples

### Basic Examples

```ts
subsetQ([1, 2, 3], [3, 1, 1]); // => true
subsetQ([3, 1], [1, 2, 3]); // => false
```

### Scope

```ts
subsetQ([], []); // => true
subsetQ(['A', 'b'], ['a'], (x, y) => x.toLowerCase() === y.toLowerCase()); // => true
```

## See Also

[`containsAll`](../c-e/containsAll.md) for the same set test, [`containsOnly`](../c-e/containsOnly.md) for the reverse inclusion, and [`symmetricDifference`](symmetricDifference.md) for the elements that differ.
