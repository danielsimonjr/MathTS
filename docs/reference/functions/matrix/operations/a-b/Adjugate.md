# Adjugate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/decompositions-1703/matrix-utils.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/decompositions-1703/matrix-utils.ts)

**Surfaces:** functions export

**Usage**

```ts
Adjugate(A: LinalgMatrixInput): number[][]
```

**See Also:** [`Band`](Band.md) · [`CenterArray`](../c-1/CenterArray.md) · [`Minors`](../m/Minors.md) · [`Permanent`](../p-1/Permanent.md) · [`adjugate`](adjugate-2.md) · [`bandwidth`](bandwidth.md) · [`cond1`](../c-1/cond1.md) · [`conde`](../c-1/conde.md)
<!-- END GENERATED -->

The transpose of the cofactor (classical adjoint) of a square numeric matrix.

## Details

- `Adjugate(A)` is the same implementation as the lower-case `adjugate`: the page [`adjugate`](adjugate-2.md) documents the shared behavior.
- The adjugate is the transpose of the matrix of cofactors, so `A·adj(A) = det(A)·I` holds up to roundoff. A 0 × 0 input returns `[]`; a 1 × 1 input returns `[[1]]`.
- The input must be square and hold only finite entries; otherwise the call throws. The cost is one determinant of size n-1 per entry, so O(n⁴) in the order n.

## Options

- None.

## Examples

### Basic Examples

```ts
Adjugate([
  [2, 1],
  [3, 4],
]); // => [[4, -1], [-3, 2]]
```

### Properties & Relations

```ts
Adjugate([
  [1, 2, 3],
  [4, 5, 6],
  [7, 8, 10],
])[1][2]; // => 6
```

## See Also

[`adjugate`](adjugate-2.md) is the lower-case spelling, [`Minors`](../m/Minors.md) lists the minors, and [`det`](../../../functions/factories/d-h/det.md) in the `functions` package computes the determinant.
