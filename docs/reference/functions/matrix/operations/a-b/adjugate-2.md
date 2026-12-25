# adjugate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/decompositions-1703/matrix-utils.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/decompositions-1703/matrix-utils.ts)

**Surfaces:** functions export

**Usage**

```ts
adjugate(A: LinalgMatrixInput): number[][]
```

**See Also:** [`Adjugate`](Adjugate.md) · [`Band`](Band.md) · [`CenterArray`](../c-1/CenterArray.md) · [`Minors`](../m-n/Minors.md) · [`Permanent`](../p-1/Permanent.md) · [`bandwidth`](bandwidth.md) · [`cond1`](../c-1/cond1.md) · [`conde`](../c-1/conde.md)
<!-- END GENERATED -->

The transpose of the cofactor (classical adjoint) of a square numeric matrix.

## Details

- `adjugate(A)` is identical to [`Adjugate`](Adjugate.md); see that page for the details.

## Options

- None.

## Examples

### Basic Examples

```ts
adjugate([
  [2, 1],
  [3, 4],
]); // => [[4, -1], [-3, 2]]
```

## See Also

[`Adjugate`](Adjugate.md) is the capitalized spelling and [`Minors`](../m-n/Minors.md) lists the minors.
