# matrix_norm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/decompositions-1703/matrix-utils.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/decompositions-1703/matrix-utils.ts)

**Surfaces:** functions export

**Usage**

```ts
matrix_norm(x: unknown, options?: MatrixNormOptions): number | unknown[]
```

**See Also:** [`Adjugate`](../a-b/Adjugate.md) · [`Band`](../a-b/Band.md) · [`CenterArray`](../c-1/CenterArray.md) · [`Minors`](Minors.md) · [`Permanent`](../p-1/Permanent.md) · [`adjugate`](../a-b/adjugate-2.md) · [`bandwidth`](../a-b/bandwidth.md) · [`cond1`](../c-1/cond1.md)
<!-- END GENERATED -->

Snake-case spelling of `matrixNorm`.

## Details

- `matrix_norm(x, options?)` is identical to [`matrixNorm`](matrixNorm.md); see that page for details.

## Options

- The options of [`matrixNorm`](matrixNorm.md) apply unchanged.

## Examples

### Basic Examples

```ts
matrix_norm([
  [3, 0],
  [0, 4],
]); // => 5
```

## See Also

[`matrixNorm`](matrixNorm.md) is the camel-case spelling.
