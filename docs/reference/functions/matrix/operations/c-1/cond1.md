# cond1

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/decompositions-1703/matrix-utils.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/decompositions-1703/matrix-utils.ts)

**Surfaces:** functions export

**Usage**

```ts
cond1(A: LinalgMatrixInput): number
```

**See Also:** [`Adjugate`](../a-b/Adjugate.md) · [`Band`](../a-b/Band.md) · [`CenterArray`](CenterArray.md) · [`Minors`](../m/Minors.md) · [`Permanent`](../p-1/Permanent.md) · [`adjugate`](../a-b/adjugate-2.md) · [`bandwidth`](../a-b/bandwidth.md) · [`conde`](../c-2/conde.md)
<!-- END GENERATED -->

Condition number of a matrix in the 1-norm (largest and smallest column-sum ratio).

## Details

- `cond1(A)` returns the matrix condition number in the 1-norm: the product of the 1-norms of `A` and `A⁻¹`, computed through its LU factors.
- Square and finite input required; a singular or non-finite matrix returns `Infinity`, `NaN` for `NaN` entries.

## Options

- None.

## Examples

### Basic Examples

```ts
cond1([
  [2, 0],
  [0, 1],
]); // => 2
```

## See Also

[`conde`](../c-2/conde.md) uses the Frobenius norm and [`condi`](../c-2/condi.md) the infinity norm.
