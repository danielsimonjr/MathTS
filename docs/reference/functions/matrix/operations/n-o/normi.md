# normi

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/decompositions-1703/matrix-utils.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/decompositions-1703/matrix-utils.ts)

**Surfaces:** functions export

**Usage**

```ts
normi(x: unknown): number | Unit
```

**See Also:** [`Adjugate`](../a-b/Adjugate.md) · [`Band`](../a-b/Band.md) · [`CenterArray`](../c-1/CenterArray.md) · [`Minors`](../m/Minors.md) · [`Permanent`](../p-1/Permanent.md) · [`adjugate`](../a-b/adjugate-2.md) · [`bandwidth`](../a-b/bandwidth.md) · [`cond1`](../c-1/cond1.md)
<!-- END GENERATED -->

Infinity norm of a vector or matrix.

## Details

- `normi(x)` returns the maximum absolute entry for a vector and the maximum absolute row sum for a matrix; a `Unit` input keeps its unit.

## Options

- None.

## Examples

### Basic Examples

```ts
normi([1, -5, 3]); // => 5
```

### Scope

```ts
normi([
  [1, -2],
  [3, 4],
]); // => 7
```

## See Also

[`norm1`](norm1.md), [`norme`](norme.md), and [`matrixNorm`](../m/matrixNorm.md) give the other views.
