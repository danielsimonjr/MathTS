# wilkinson

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/special-matrices/matlab-constructors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/special-matrices/matlab-constructors.ts)

**Surfaces:** functions export

**Usage**

```ts
wilkinson(n: number): number[][]
```

**See Also:** [`convolutionMatrix`](../c-2/convolutionMatrix.md) · [`convolution_matrix`](../c-2/convolution_matrix.md) · [`fiedlerCompanion`](../e-f/fiedlerCompanion.md) · [`fiedler_companion`](../e-f/fiedler_companion.md) · [`invpascal`](../g-i/invpascal.md) · [`magic`](../m-n/magic.md) · [`rosser`](../q-r/rosser.md) · [`toeplitz`](../t-u/toeplitz.md)
<!-- END GENERATED -->

Build the `n × n` Wilkinson W+ test matrix.

## Details

- `wilkinson(n)` returns the symmetric tridiagonal matrix with diagonal `|mid - i|` (`mid = (n-1)/2`) and off-diagonal `1`s — the classic paired-eigenvalue test of Wilkinson (`W21+` for `n = 21`).

## Options

- None.

## Examples

### Basic Examples

```ts
wilkinson(3); // => [[1, 1, 0], [1, 0, 1], [0, 1, 1]]
```

## See Also

[`rosser`](../q-r/rosser.md) gives the 8 × 8 dense test matrix, and [`eigvalsh`](../e-f/eigvalsh.md)-style symmetric solvers read this one.
