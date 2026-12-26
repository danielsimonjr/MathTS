# gsvd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/decompositions-1703/eigh-svd.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/decompositions-1703/eigh-svd.ts)

**Surfaces:** functions export

**Usage**

```ts
gsvd(A: LinalgMatrixInput, B: LinalgMatrixInput): GsvdResult
```

**See Also:** [`condeig`](../c-1/condeig.md) · [`eigh`](../e/eigh.md) · [`eigsK`](../e/eigsK.md) · [`eigvalsh`](../e/eigvalsh.md) · [`svdappend`](../s-3/svdappend.md) · [`svdsketch`](../s-3/svdsketch.md) · [`svdvals`](../s-3/svdvals.md)
<!-- END GENERATED -->

Generalized singular value decomposition of a matrix pair.

## Details

- `gsvd(A, B)` factors the stacked system: with `A` being `m × n` and `B` being `p × n`, it returns `{ U, V, X, C, S, generalizedSingularValues }` such that `A = U·C·Xᵀ` and `B = V·S·Xᵀ`, with `C` and `S` holding nonnegative diagonals and the generalized singular values `C[i]/S[i]`.
- The pair must share the column count; the generalized values come out in descending order.

## Options

- None.

## Examples

### Basic Examples

```ts
const r = gsvd(
  [
    [1, 0],
    [0, 2],
  ],
  [
    [3, 0],
    [0, 4],
  ]
);
r.generalizedSingularValues.length; // => 2
```

## See Also

[`svd`](../s-2/svd.md) is the single-matrix case, and [`qr`](../../../functions/factories/m-r/qr.md) gives the other two-factor form.
