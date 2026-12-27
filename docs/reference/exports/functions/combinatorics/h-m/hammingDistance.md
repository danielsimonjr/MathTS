# hammingDistance

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/permutations.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/permutations.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
hammingDistance(u: string | readonly unknown[], v: string | readonly unknown[]): number
```

**See Also:** [`cycles`](../c-e/cycles.md) · [`findPermutation`](../f-g/findPermutation.md) · [`inversePermutation`](inversePermutation.md) · [`matchingDissimilarity`](matchingDissimilarity.md) · [`permutationCycles`](../n-r/permutationCycles.md) · [`permuteList`](../n-r/permuteList.md) · [`signature`](../s-u/signature.md)
<!-- END GENERATED -->

Count the positions at which two equal-length sequences differ.

## Details

- `hammingDistance(u, v)` counts differing positions between two strings or two arrays.
- Both arguments must have the same type and length; array elements are compared by structural equality.
- Different lengths throw `RangeError` and mixed types throw `TypeError`.

## Examples

### Basic Examples

```ts
hammingDistance('karolin', 'kathrin'); // => 3
hammingDistance([1, 2], [1, 3]); // => 1
```

### Scope

```ts
hammingDistance('', ''); // => 0
hammingDistance([1, [2]], [1, [2]]); // => 0
```

## See Also

[`matchingDissimilarity`](matchingDissimilarity.md) for the normalized ratio.
