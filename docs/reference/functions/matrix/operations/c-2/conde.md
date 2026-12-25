# conde

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/decompositions-1703/matrix-utils.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/decompositions-1703/matrix-utils.ts)

**Surfaces:** functions export

**Usage**

```ts
conde(A: LinalgMatrixInput): number
```

**See Also:** [`Adjugate`](../a-b/Adjugate.md) · [`Band`](../a-b/Band.md) · [`CenterArray`](../c-1/CenterArray.md) · [`Minors`](../m/Minors.md) · [`Permanent`](../p-1/Permanent.md) · [`adjugate`](../a-b/adjugate-2.md) · [`bandwidth`](../a-b/bandwidth.md) · [`cond1`](../c-1/cond1.md)
<!-- END GENERATED -->

Frobenius-norm condition number of a square matrix.

## Details

- `conde(A)` returns the condition number in the Frobenius norm: `‖A‖_F · ‖A⁻¹‖_F` computed through the LU factors.
- Square and finite input required; a singular or non-finite matrix returns `Infinity` (or `NaN` for `NaN` entries).

## Options

- None.

## Examples

### Basic Examples

```ts
conde([
  [2, 0],
  [0, 1],
]); // => 2.5
```

## See Also

[`cond1`](../c-1/cond1.md) uses the 1-norm, and [`condeig`](condeig.md) computes per-eigenvalue condition numbers instead.
