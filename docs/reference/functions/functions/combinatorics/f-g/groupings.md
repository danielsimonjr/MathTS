# groupings

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/counting-structures.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/counting-structures.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
groupings<T>(list: readonly T[], aritySpec?: number | readonly number[]): GroupingNode<T>[]
groupings<T, R>(list: readonly T[], aritySpec: number | readonly number[], options: { combine: (items: readonly (T | R)[]) => R }): (T | R)[]
groupings<T, R>(list: readonly T[], aritySpec: number | readonly number[] = 2, options?: GroupingsOptions<T, R>): GroupingNode<T>[] | (T | R)[]
```

**See Also:** [`bellY`](../a-b/bellY.md) · [`cycleIndexPolynomial`](../c-e/cycleIndexPolynomial.md) · [`deBruijnSequence`](../c-e/deBruijnSequence.md) · [`finiteAbelianGroupCount`](finiteAbelianGroupCount.md) · [`finiteGroupCount`](finiteGroupCount.md) · [`karyTree`](../h-m/karyTree.md)
<!-- END GENERATED -->

Generate all parenthesizations of a list with given arities.

## Details

- `groupings(list, k)` returns every full `k`-ary tree over the list; the default `k = 2` gives the `Catalan(n-1)` binary groupings.
- An array of arities allows mixed-arity groupings, including the little Schröder family for arities `2..n`.
- The `combine` option replaces the nested-array nodes with a custom value; the total number of groupings is capped at 100,000.

## Examples

### Basic Examples

```ts
groupings(['a', 'b', 'c'], 2, { combine: (xs) => '(' + xs.join('+') + ')' }); // => ["(a+(b+c))", "((a+b)+c)"]
groupings([1, 2, 3, 4, 5], 3).length; // => 3
```

### Scope

```ts
groupings(['a', 'b'], 2, { combine: (xs) => '(' + xs.join('+') + ')' }); // => ["(a+b)"]
```

## See Also

[`catalan`](../../typed/c-1/catalan.md) and [`narayana`](../../numbertheory/m-o/narayana.md) for the counts and [`permutationsGen`](../../numbertheory/p-q/permutationsGen.md) for ordered arrangements.
