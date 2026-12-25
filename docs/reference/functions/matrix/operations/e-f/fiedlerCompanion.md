# fiedlerCompanion

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/special-matrices/matlab-constructors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/special-matrices/matlab-constructors.ts)

**Surfaces:** functions export

**Usage**

```ts
fiedlerCompanion(a: ComplexVectorInput): number[][] | Complex[][]
```

**See Also:** [`convolutionMatrix`](../c-2/convolutionMatrix.md) · [`convolution_matrix`](../c-2/convolution_matrix.md) · [`fiedler_companion`](fiedler_companion.md) · [`invpascal`](../g-i/invpascal.md) · [`magic`](../m-n/magic.md) · [`rosser`](../q-r/rosser.md) · [`toeplitz`](../t-u/toeplitz.md) · [`wilkinson`](../v-w/wilkinson.md)
<!-- END GENERATED -->

Build the Fiedler companion matrix of a polynomial.

## Details

- `fiedlerCompanion(a)` returns the Fiedler companion matrix whose characteristic polynomial matches the coefficient vector `a` (leading coefficient first, `a[0] != 0`). The layout keeps the two diagonal staircase directions balanced rather than banded to one corner.
- A vector of one coefficient (the constant polynomial) gives the empty matrix `[]`.

## Options

- None.

## Examples

### Basic Examples

```ts
fiedlerCompanion([1, -3, 2])[0]; // => [3, -2]
```

## See Also

[`fiedler_companion`](fiedler_companion.md) is the snake-case spelling, and `compan` in the `functions` package builds the classic companion form.
