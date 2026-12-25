# Minors

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/decompositions-1703/matrix-utils.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/decompositions-1703/matrix-utils.ts)

**Surfaces:** functions export

**Usage**

```ts
Minors(A: LinalgMatrixInput, k?: number): number[][]
```

**See Also:** [`Adjugate`](../a-b/Adjugate.md) · [`Band`](../a-b/Band.md) · [`CenterArray`](../c-1/CenterArray.md) · [`Permanent`](../p-1/Permanent.md) · [`adjugate`](../a-b/adjugate-2.md) · [`bandwidth`](../a-b/bandwidth.md) · [`cond1`](../c-1/cond1.md) · [`conde`](../c-2/conde.md)
<!-- END GENERATED -->

Compute the minors of a rectangular matrix.

## Details

- `Minors(A, k?)` is the same implementation as `minors`: the page [`minors`](minors-2.md) documents the shared behavior.

## Options

- The options of [`minors`](minors-2.md) apply unchanged.

## Examples

### Basic Examples

```ts
Minors(
  [
    [2, 1],
    [3, 4],
  ],
  2
); // => [[5]]
```

## See Also

[`minors`](minors-2.md) is the lower-case spelling, and [`Adjugate`](../a-b/Adjugate.md) arranges the cofactors instead.
