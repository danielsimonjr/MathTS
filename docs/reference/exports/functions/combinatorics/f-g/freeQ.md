# freeQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/predicates.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
freeQ(expr: unknown, pattern: PatternMatcher<unknown>, options?: FreeQOptions): boolean
```

**See Also:** [`allMatch`](../a-b/allMatch.md) · [`allTrue`](../a-b/allTrue.md) · [`anyMatch`](../a-b/anyMatch.md) · [`anyTrue`](../a-b/anyTrue.md) · [`combinationTable`](../c-e/combinationTable.md) · [`containsAll`](../c-e/containsAll.md) · [`containsAny`](../c-e/containsAny.md) · [`containsExactly`](../c-e/containsExactly.md)
<!-- END GENERATED -->

Test whether a nested expression contains no subexpression matching a pattern.

## Details

- `freeQ(expr, pattern)` is false when `expr` itself, a nested array element, or a plain-object value matches a predicate, `RegExp`, or literal pattern.
- The `maxDepth` option limits recursion; circular object references are handled without infinite recursion.

## Examples

### Basic Examples

```ts
freeQ([1, [2, { a: 3 }]], 4); // => true
freeQ([1, [2, { a: 3 }]], 3); // => false
```

### Scope

```ts
freeQ([1, [2, [3]]], 3, { maxDepth: 1 }); // => true
freeQ([1, 'hello'], /^he/); // => false
```

## See Also

[`anyMatch`](../a-b/anyMatch.md) for a flat test and [`containsNone`](../c-e/containsNone.md) for list-level exclusion.
