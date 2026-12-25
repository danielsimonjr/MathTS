# magic

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/special-matrices/matlab-constructors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/special-matrices/matlab-constructors.ts)

**Surfaces:** functions export

**Usage**

```ts
magic(n: number): number[][]
```

**See Also:** [`convolutionMatrix`](../c-2/convolutionMatrix.md) · [`convolution_matrix`](../c-2/convolution_matrix.md) · [`fiedlerCompanion`](../f-h/fiedlerCompanion.md) · [`fiedler_companion`](../f-h/fiedler_companion.md) · [`invpascal`](../i-j/invpascal.md) · [`rosser`](../q-r/rosser.md) · [`toeplitz`](../t-u/toeplitz.md) · [`wilkinson`](../v-w/wilkinson.md)
<!-- END GENERATED -->

Build the `n × n` magic square with equal row, column, and diagonal sums.

## Details

- `magic(n)` builds the classic magic square: the Siamese construction for odd orders, the Strachey scheme for singly even, and complement pairs for doubly even orders. The row, column, and both diagonal sums are equal (`n·(n²+1)/2`).
- The 2 × 2 case is the special rotation `[[1, 3], [4, 2]]` (rows and columns still sum, diagonals do not).

## Options

- None.

## Examples

### Basic Examples

```ts
magic(3); // => [[8, 1, 6], [3, 5, 7], [4, 9, 2]]
```

## See Also

[`gallery('hilb', n)`](../f-h/gallery.md) builds a different test matrix, and [`toeplitz`](../t-u/toeplitz.md) gives another classic structured one.
