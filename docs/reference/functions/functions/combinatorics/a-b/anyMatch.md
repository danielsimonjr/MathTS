# anyMatch

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/predicates.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
anyMatch<T>(list: readonly T[] | (ArrayLike<T> & ArrayBufferView), pattern: PatternMatcher<T>): boolean
```

**See Also:** [`allMatch`](allMatch.md) · [`allTrue`](allTrue.md) · [`anyTrue`](anyTrue.md) · [`combinationTable`](../c-e/combinationTable.md) · [`containsAll`](../c-e/containsAll.md) · [`containsAny`](../c-e/containsAny.md) · [`containsExactly`](../c-e/containsExactly.md) · [`containsNone`](../c-e/containsNone.md)
<!-- END GENERATED -->

Test whether at least one element of a list matches a pattern.

## Details

- `anyMatch(list, pattern)` returns true when some element matches a predicate, `RegExp`, or literal/structural pattern.
- An empty list gives false.

## Examples

### Basic Examples

```ts
anyMatch(['cat', 'dog'], /^d/); // => true
anyMatch(['cat', 'dog'], /^z/); // => false
```

### Scope

```ts
anyMatch([1, 2, NaN], NaN); // => true
```

## See Also

[`allMatch`](allMatch.md) for the universal test and [`anyTrue`](anyTrue.md) for a plain predicate.
