# matchingDissimilarity

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/permutations.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/permutations.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
matchingDissimilarity(u: string | readonly unknown[], v: string | readonly unknown[]): number
```

**See Also:** [`cycles`](../c-e/cycles.md) · [`findPermutation`](../f-g/findPermutation.md) · [`hammingDistance`](hammingDistance.md) · [`inversePermutation`](inversePermutation.md) · [`permutationCycles`](../n-r/permutationCycles.md) · [`permuteList`](../n-r/permuteList.md) · [`signature`](../s-u/signature.md)
<!-- END GENERATED -->

Compute the fraction of differing positions between two sequences.

## Details

- `matchingDissimilarity(u, v)` is `hammingDistance(u, v) / u.length`.
- It returns `NaN` for two empty inputs and a value in `[0, 1]` otherwise.
- Both inputs must be strings or both arrays of the same length.

## Examples

### Basic Examples

```ts
matchingDissimilarity('abcd', 'abef'); // => 0.5
matchingDissimilarity('same', 'same'); // => 0
```

### Scope

```ts
matchingDissimilarity([], []); // => NaN
matchingDissimilarity('karolin', 'kathrin'); // => 0.42857142857142855
```

## See Also

[`hammingDistance`](hammingDistance.md) for the unnormalized count.
