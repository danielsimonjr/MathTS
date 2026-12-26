# slu

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-13.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-13.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
slu(name: string, signatures: { [x: string]: (...args: never[]) => unknown; } | TypedFunction, ...moreSignatures: Array<{ [x: string]: (...args: never[]) => unknown; } | import("@daniel...
slu(...args: unknown[]): unknown
```

**See Also:** [`column`](../a-c/column.md) · [`cross`](../a-c/cross.md) · [`csChol`](../a-c/csChol.md) · [`csLu`](../a-c/csLu.md) · [`csSpsolve`](../a-c/csSpsolve.md) · [`diff`](../d-h/diff.md) · [`freqz`](../d-h/freqz.md) · [`indexFn`](../i-l/indexFn.md)
<!-- END GENERATED -->

Sparse LU factorization with ordering and partial pivoting.

## Details

- `slu(A, order, threshold)` factorizes the sparse matrix `A` (a `sparse()` result) after the [`csAmd`](../a-c/csAmd.md) ordering at `order` (0: natural, 1-3: the approximate-minimum-degree variants) and the pivoting `threshold` relative to the largest entry of each column.
- The result is `{ L, U, p, q, toString }`: the unit lower triangular `L`, the upper triangular `U`, the row permutation `p`, the column permutation `q`, and a printable summary.
- `toString()` prints the factors and the permutations, so a failed factorization reads directly from the call.

## Examples

### Basic Examples

```ts
slu(
  sparse([
    [4, 1],
    [1, 3],
  ]),
  1,
  0.001
).toString(); // => "L: [[1, 0], [0.25, 1]]\nU: [[4, 1], [0, 2.75]]\np: 0,1\nq: 0,1\n"
```

## See Also

[`csLu`](../a-c/csLu.md) is the numeric core [`slu`](slu.md) drives, and [`lup`](../i-l/lup.md) is the dense variant of the same decomposition.
