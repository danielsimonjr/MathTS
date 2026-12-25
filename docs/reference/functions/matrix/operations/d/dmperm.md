# dmperm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/sparse-linalg/sparse-ordering.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/sparse-linalg/sparse-ordering.ts)

**Surfaces:** functions export

**Usage**

```ts
dmperm(A: SparseMatrixInput): DmpermResult
```

**See Also:** [`colamd`](../c-1/colamd.md) · [`colperm`](../c-1/colperm.md) · [`dissect`](dissect.md) · [`equilibrate`](../e-f/equilibrate.md) · [`etree`](../e-f/etree.md) · [`isSptriangular`](../g-i/isSptriangular.md) · [`sparseConnectedComponents`](../s-1/sparseConnectedComponents.md) · [`spaugment`](../s-2/spaugment.md)
<!-- END GENERATED -->

Dulmage-Mendelsohn decomposition of a sparse matrix's structural pattern.

## Details

- `dmperm(A)` returns `{ p, q, r, s, cc, rr }`: row and column permutations `p`, `q` put the maximum matching on the diagonal and expose the coarse (`cc`, `rr`) and fine (`r`, `s`) block structure of the nonzero pattern.
- A full structural rank gives square diagonal blocks; unmatched rows/columns separate into the underdetermined and overdetermined boundary blocks that `cc` and `rr` bound.

## Options

- None.

## Examples

### Basic Examples

```ts
const r = dmperm([
  [0, 2],
  [3, 0],
]);
r.p[0] !== undefined && r.q[0] !== undefined; // => true
```

## See Also

[`sprank`](../s-2/sprank.md) gives just the structural rank number, and [`colperm`](../c-1/colperm.md) gives a cheap count-based ordering.
