# permuteList

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/permutations.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/permutations.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
permuteList<T>(list: readonly T[], perm: PermutationInput): T[]
```

**See Also:** [`cycles`](../c-e/cycles.md) · [`findPermutation`](../f-g/findPermutation.md) · [`hammingDistance`](../h-m/hammingDistance.md) · [`inversePermutation`](../h-m/inversePermutation.md) · [`matchingDissimilarity`](../h-m/matchingDissimilarity.md) · [`permutationCycles`](permutationCycles.md) · [`signature`](../s-u/signature.md)
<!-- END GENERATED -->

Move the elements of a list according to a permutation.

## Details

- `permuteList(list, perm)` places `list[i]` at index `perm[i]`; trailing elements stay fixed when the permutation is shorter.
- Composing permutations composes the actions: `permuteList(permuteList(list, p), q)` equals `permuteList(list, p * q)`.

## Examples

### Basic Examples

```ts
permuteList(['a', 'b', 'c'], [1, 2, 0]); // => ["c", "a", "b"]
permuteList(['a', 'b', 'c'], cycles([[0, 2]])); // => ["c", "b", "a"]
```

### Scope

```ts
permuteList(['a', 'b', 'c'], [1, 0]); // => ["b", "a", "c"]
```

### Properties and Relations

Apply the inverse permutation to put the elements back in their original positions.

```ts
const p = [1, 2, 0];
const moved = permuteList(['a', 'b', 'c'], p);
permuteList(moved, inversePermutation(p)); // => ['a', 'b', 'c']
```

## See Also

[`permutationProduct`](permutationProduct.md) for the composition and [`findPermutation`](../f-g/findPermutation.md) for a sorting permutation.
