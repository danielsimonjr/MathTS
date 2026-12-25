# rosser

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/special-matrices/matlab-constructors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/special-matrices/matlab-constructors.ts)

**Surfaces:** functions export

**Usage**

```ts
rosser(): number[][]
```

**See Also:** [`convolutionMatrix`](../c-2/convolutionMatrix.md) · [`convolution_matrix`](../c-2/convolution_matrix.md) · [`fiedlerCompanion`](../e-f/fiedlerCompanion.md) · [`fiedler_companion`](../e-f/fiedler_companion.md) · [`invpascal`](../g-i/invpascal.md) · [`magic`](../m-n/magic.md) · [`toeplitz`](../t-u/toeplitz.md) · [`wilkinson`](../v-w/wilkinson.md)
<!-- END GENERATED -->

Build the classic 8 × 8 Rosser test matrix.

## Details

- `rosser()` returns the symmetric Willoughby-Rosser matrix with its notoriously clustered spectrum (one double eigenvalue and near-degenerate pairs), a standard check for eigenvalue solvers.

## Options

- None.

## Examples

### Basic Examples

```ts
rosser()[0]; // => [611, 196, -192, 407, -8, -52, -49, 29]
```

## See Also

[`wilkinson`](../v-w/wilkinson.md) builds another symmetric test matrix, and [`eigvals`](../e-f/eigvals.md) solves this one.
