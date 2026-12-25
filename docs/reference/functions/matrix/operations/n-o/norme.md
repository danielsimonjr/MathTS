# norme

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/decompositions-1703/matrix-utils.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/decompositions-1703/matrix-utils.ts)

**Surfaces:** functions export

**Usage**

```ts
norme(x: unknown): number | Unit
```

**See Also:** [`Adjugate`](../a-b/Adjugate.md) · [`Band`](../a-b/Band.md) · [`CenterArray`](../c-1/CenterArray.md) · [`Minors`](../m/Minors.md) · [`Permanent`](../p-1/Permanent.md) · [`adjugate`](../a-b/adjugate-2.md) · [`bandwidth`](../a-b/bandwidth.md) · [`cond1`](../c-1/cond1.md)
<!-- END GENERATED -->

Frobenius (Euclidean) norm of a vector or matrix.

## Details

- `norme(x)` returns the square root of the sum of squared entries over the whole input (vectors included); a `Unit` input keeps its unit.

## Options

- None.

## Examples

### Basic Examples

```ts
norme([3, 4]); // => 5
```

### Scope

```ts
norme([
  [1, 2],
  [2, 4],
]); // => 5
```

## See Also

[`norm1`](norm1.md), [`normi`](normi.md), and [`vectorNorm`](../v-w/vectorNorm.md) give the other orders.
