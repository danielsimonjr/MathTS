# norm1

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/decompositions-1703/matrix-utils.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/decompositions-1703/matrix-utils.ts)

**Surfaces:** functions export

**Usage**

```ts
norm1(x: unknown): number | Unit
```

**See Also:** [`Adjugate`](../a-b/Adjugate.md) · [`Band`](../a-b/Band.md) · [`CenterArray`](../c-1/CenterArray.md) · [`Minors`](../m/Minors.md) · [`Permanent`](../p-1/Permanent.md) · [`adjugate`](../a-b/adjugate-2.md) · [`bandwidth`](../a-b/bandwidth.md) · [`cond1`](../c-1/cond1.md)
<!-- END GENERATED -->

1-norm of a vector or matrix.

## Details

- `norm1(x)` returns the sum of absolute values for a vector and the maximum absolute column sum for a matrix; a `Unit` input keeps its unit.

## Options

- None.

## Examples

### Basic Examples

```ts
norm1([1, -2, 3]); // => 6
```

### Scope

```ts
norm1([
  [1, -2],
  [3, 4],
]); // => 6
```

## See Also

[`norme`](norme.md), [`normi`](normi.md), and [`norm`](../../../arithmetic/arith-dispatch/m-s/norm.md) in the `functions` package give the other orders.
