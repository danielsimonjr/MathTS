# hessenbergForm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/matrix-ops/decompositions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/matrix-ops/decompositions.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
hessenbergForm(AInput: NativeMatrixInput<number[][]>): HessenbergResult
```

**See Also:** [`jordanForm`](../j/jordanForm.md) · [`polarDecomposition`](../p-1/polarDecomposition.md)
<!-- END GENERATED -->

Reduce a square matrix to upper Hessenberg form by Householder reflections: `A = Q * H * Q^T`.

## Details

- `A` — Square matrix.
- Returns `{ H, Q }`, `H` upper Hessenberg, `Q` orthogonal.

## Examples

### Basic Examples

```ts
hessenbergForm([
  [1, 2],
  [4, 5],
]).H; // => [[1, 2], [4, 5]]
```

## See Also

[`jordanForm`](../j/jordanForm.md) diagonalizes where possible.
