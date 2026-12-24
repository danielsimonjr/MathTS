# inversePermutation

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/permutations.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/permutations.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
inversePermutation(perm: readonly number[]): number[]
inversePermutation(perm: CyclesObject): CyclesObject
inversePermutation(perm: PermutationInput): number[] | CyclesObject
inversePermutation(perm: PermutationInput): number[] | CyclesObject
```

**See Also:** [`cycles`](../c-e/cycles.md) · [`findPermutation`](../f-g/findPermutation.md) · [`hammingDistance`](hammingDistance.md) · [`matchingDissimilarity`](matchingDissimilarity.md) · [`permutationCycles`](../n-r/permutationCycles.md) · [`permuteList`](../n-r/permuteList.md) · [`signature`](../s-u/signature.md)
<!-- END GENERATED -->

Compute the inverse of a permutation.

## Details

- `inversePermutation(perm)` returns the permutation that undoes `perm`, in the same representation as the input.
- An array input returns a 0-based array and a `CyclesObject` input returns canonical cycles.

## Examples

### Basic Examples

```ts
inversePermutation([1, 2, 0]); // => [2, 0, 1]
permutationList(inversePermutation([1, 2, 0])); // => [2, 0, 1]
```

### Scope

```ts
permutationCycles(inversePermutation([1, 0, 2])); // => {"type":"Cycles","cycles":[[0,1]]}
```

## See Also

[`permutationPower`](../n-r/permutationPower.md) for a negative power, [`permutationProduct`](../n-r/permutationProduct.md) for composition, and [`permutationCycles`](../n-r/permutationCycles.md) for the cycle form.
