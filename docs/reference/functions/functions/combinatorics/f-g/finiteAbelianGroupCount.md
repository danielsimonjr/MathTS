# finiteAbelianGroupCount

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/counting-structures.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/counting-structures.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
finiteAbelianGroupCount(n: number | bigint): bigint
```

**See Also:** [`bellY`](../a-b/bellY.md) · [`cycleIndexPolynomial`](../c-e/cycleIndexPolynomial.md) · [`deBruijnSequence`](../c-e/deBruijnSequence.md) · [`finiteGroupCount`](finiteGroupCount.md) · [`groupings`](groupings.md) · [`karyTree`](../h-m/karyTree.md)
<!-- END GENERATED -->

Count non-isomorphic finite abelian groups of a given order.

## Details

- `finiteAbelianGroupCount(n)` returns the exact number of abelian groups of order `n` as a bigint.
- For `n = ∏ p^e` it multiplies the integer partition counts `p(e)` over the prime-power factors.
- `n` must be a positive integer; order 1 gives 1.

## Examples

### Basic Examples

```ts
finiteAbelianGroupCount(16); // => 5n
finiteAbelianGroupCount(12); // => 2n
```

### Scope

```ts
finiteAbelianGroupCount(1); // => 1n
finiteAbelianGroupCount(64n); // => 11n
```

## See Also

[`finiteGroupCount`](finiteGroupCount.md) for all groups, not only abelian groups, and [`integerPartitionsGen`](../../numbertheory/i-l/integerPartitionsGen.md) for the partition counts.
