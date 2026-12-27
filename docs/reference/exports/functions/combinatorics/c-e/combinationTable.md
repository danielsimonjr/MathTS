# combinationTable

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/predicates.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
combinationTable(...arrays: readonly (readonly unknown[] | (ArrayLike<unknown> & ArrayBufferView))[]): unknown[][]
```

**See Also:** [`allMatch`](../a-b/allMatch.md) · [`allTrue`](../a-b/allTrue.md) · [`anyMatch`](../a-b/anyMatch.md) · [`anyTrue`](../a-b/anyTrue.md) · [`containsAll`](containsAll.md) · [`containsAny`](containsAny.md) · [`containsExactly`](containsExactly.md) · [`containsNone`](containsNone.md)
<!-- END GENERATED -->

Enumerate the Cartesian product of one or more lists as rows.

## Details

- `combinationTable(...arrays)` returns every tuple with one element from each array; the last array varies fastest.
- No arguments gives `[[]]`; any empty input gives `[]`.
- The product size is capped at `COMBINATION_TABLE_MAX_ROWS`; typed-array inputs are accepted.

## Examples

### Basic Examples

```ts
combinationTable([1, 2], [3, 4]); // => [[1, 3], [1, 4], [2, 3], [2, 4]]
combinationTable([1, 2], ['a', 'b'], [true]); // => [[1, "a", true], [1, "b", true], [2, "a", true], [2, "b", true]]
```

### Scope

```ts
combinationTable(); // => [[]]
combinationTable([1, 2], []); // => []
```

### Applications

Enumerate the four configurations in a two-factor experiment.

```ts
combinationTable(['low', 'high'], [10, 20]); // => [['low', 10], ['low', 20], ['high', 10], ['high', 20]]
```

## See Also

[`combinationsGen`](../../numbertheory/c-e/combinationsGen.md) for k-element subsets and [`permutationsGen`](../../numbertheory/p-q/permutationsGen.md) for ordered arrangements.
