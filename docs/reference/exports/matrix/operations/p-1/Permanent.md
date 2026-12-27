# Permanent

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/decompositions-1703/matrix-utils.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/decompositions-1703/matrix-utils.ts)

**Surfaces:** functions export

**Usage**

```ts
Permanent(A: LinalgMatrixInput): number
```

**See Also:** [`Adjugate`](../a-b/Adjugate.md) · [`Band`](../a-b/Band.md) · [`CenterArray`](../c-1/CenterArray.md) · [`Minors`](../m/Minors.md) · [`adjugate`](../a-b/adjugate-2.md) · [`bandwidth`](../a-b/bandwidth.md) · [`cond1`](../c-1/cond1.md) · [`conde`](../c-1/conde.md)
<!-- END GENERATED -->

Compute the permanent of a square matrix.

## Details

- `Permanent(A)` is the same implementation as `permanent`: the page [`permanent`](permanent-2.md) documents the shared behavior.

## Options

- The options of [`permanent`](permanent-2.md) apply unchanged.

## Examples

### Basic Examples

```ts
Permanent([
  [1, 2],
  [3, 4],
]); // => 10
```

## See Also

[`permanent`](permanent-2.md) is the lower-case spelling, and [`det`](../../../functions/factories/d-h/det.md) swaps the sign pattern.
