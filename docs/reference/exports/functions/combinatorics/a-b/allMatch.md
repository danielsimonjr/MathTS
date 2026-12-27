# allMatch

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/predicates.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
allMatch<T>(list: readonly T[] | (ArrayLike<T> & ArrayBufferView), pattern: PatternMatcher<T>): boolean
```

**See Also:** [`allTrue`](allTrue.md) · [`anyMatch`](anyMatch.md) · [`anyTrue`](anyTrue.md) · [`combinationTable`](../c-e/combinationTable.md) · [`containsAll`](../c-e/containsAll.md) · [`containsAny`](../c-e/containsAny.md) · [`containsExactly`](../c-e/containsExactly.md) · [`containsNone`](../c-e/containsNone.md)
<!-- END GENERATED -->

Test whether every element of a list matches a pattern.

## Details

- `allMatch(list, pattern)` returns true exactly when every element matches `pattern`.
- The pattern can be a predicate, a `RegExp` for strings, or a literal/structural value; typed arrays are accepted.
- An empty list gives true.

## Examples

### Basic Examples

```ts
allMatch(['cat', 'car'], /^ca/); // => true
allMatch(['cat', 'dog'], /^ca/); // => false
```

### Scope

```ts
allMatch([2, 4], (x) => x > 0); // => true
allMatch([], () => false); // => true
```

## See Also

[`anyMatch`](anyMatch.md) for the existential test and [`allTrue`](allTrue.md) for a plain predicate.
