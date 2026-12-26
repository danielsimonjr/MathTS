# createTranspose

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/bridge/matrix-factories/transpose.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/bridge/matrix-factories/transpose.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
createTranspose(scope: Record<string, unknown>): TypedFunction
```

<!-- END GENERATED -->

Factory that creates the `transpose` typed function (matrix transpose).

## Details

- Takes a scope with dependencies `typed` and `matrix`.
- The produced `transpose` reflects a two-dimensional matrix over its main diagonal; one-dimensional vectors and scalars are returned unchanged.

## Examples

### Basic Examples

```ts
const transpose = createTranspose({ typed, matrix });
transpose([
  [1, 2, 3],
  [4, 5, 6],
]); // => [[1, 4], [2, 5], [3, 6]]
```

## See Also

[`createCtranspose`](createCtranspose.md), [`diag`](../../../functions/factories/d-h/diag.md), and [`inv`](../../../functions/factories/i-l/inv.md).
