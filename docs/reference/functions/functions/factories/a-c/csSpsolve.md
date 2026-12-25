# csSpsolve

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-13.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-13.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
csSpsolve(g: SparseMatrixData, b: SparseMatrixData, k: number, xi: number[], x: unknown[], pinv: number[] | null, lo: boolean): number
```

**See Also:** [`column`](column.md) · [`cross`](cross.md) · [`csChol`](csChol.md) · [`csLu`](csLu.md) · [`diff`](../d-h/diff.md) · [`freqz`](../d-h/freqz.md) · [`indexFn`](../i-l/indexFn.md) · [`intersect`](../i-l/intersect.md)
<!-- END GENERATED -->

One column of a sparse triangular solve, in place (the CSparse port `cs_spsolve`).

## Details

- `csSpsolve(G, B, k, xi, x, pinv, lo)` solves column `k` of `G·x = B` and writes the solution into the workspace `x` that the caller hands in: the reach set `xi` carries the nonzero pattern, `pinv` is the optional inverse row permutation (`null` for the lower system), and `lo` selects the lower (`true`) or upper (`false`) triangular convention.
- The return value is `top`, the index at which the nonzero pattern of the solution starts inside `xi`; the values are read out of `x`.
- The caller clears the workspace between columns, so a driver ([`usolve`](../u-z/usolve.md), `linsolve`, `slu`) reuses one `x` across the whole solve.

## Examples

### Basic Examples

The one-by-one system `2·x = 3`, with the workspace read back after the call:

```ts
const g1 = { _size: [1, 1], _index: [0], _ptr: [0, 1], _values: [2] };
const b1 = { _size: [1, 1], _index: [0], _ptr: [0, 1], _values: [3] };
const x1 = [];
csSpsolve(g1, b1, 0, [0], x1, null, false); // => 0
x1; // => [1.5]
```

## See Also

[`csLu`](csLu.md) factorizes the same CSC data with pivoting, and [`usolve`](../u-z/usolve.md) is the plain upper-triangular solve consumers call.
