# csSymperm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-04.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-04.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
csSymperm(a: SparseMatrixData, pinv: number[] | null, values: boolean): SparseMatrixData
```

**See Also:** [`concat`](concat.md) · [`csAmd`](csAmd.md) · [`csCounts`](csCounts.md) · [`csSqr`](csSqr.md) · [`inv`](../i-l/inv.md) · [`isInteger`](../i-l/isInteger.md) · [`lsolve`](../i-l/lsolve.md) · [`lsolveAll`](../i-l/lsolveAll.md)
<!-- END GENERATED -->

Symmetric permutation `C = P·A·P'` of a sparse matrix, reading only its upper triangular part (the CSparse port `cs_symperm`).

## Details

- `csSymperm(a, pinv, values)` permutes the rows and columns of `A` by the inverse permutation `pinv` (`null` for the identity) and returns the permuted CSC data. With `values = false` the result carries structure only (`_values` is `null`).
- The function reads the **upper triangular part** of `A` only (`row <= column`): an entry below the diagonal stays out, which is why a caller that holds just the triangle of `A` still gets a full symmetric result. A conjugated entry appears where the transpose reflection would write a `conj`-sensitive value.
- `csChol` calls this function on each factorization whose analysis carries a permutation, so the symmetric path of the Cholesky factorization stays allocation-free of extra passes.

## Examples

### Basic Examples

The structure of a permuted one-by-one matrix (values suppressed):

```ts
const a0 = { _size: [1, 1], _index: [0], _ptr: [0, 1], _values: [4] };
const c = csSymperm(a0, null, false);
c._values; // => null
c._index; // => [0]
```

## See Also

[`csChol`](csChol.md) is the consumer that symmetrizes with a permutation, and [`csSqr`](csSqr.md) produces the [`pinv`](../../typed/p-1/pinv.md) it reads.
