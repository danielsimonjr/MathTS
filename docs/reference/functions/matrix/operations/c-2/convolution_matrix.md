# convolution_matrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/special-matrices/matlab-constructors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/special-matrices/matlab-constructors.ts)

**Surfaces:** functions export

**Usage**

```ts
convolution_matrix(a: ComplexVectorInput, n: number, mode?: ConvolutionMode): number[][] | Complex[][]
```

**See Also:** [`convolutionMatrix`](convolutionMatrix.md) · [`fiedlerCompanion`](../f-h/fiedlerCompanion.md) · [`fiedler_companion`](../f-h/fiedler_companion.md) · [`invpascal`](../i-j/invpascal.md) · [`magic`](../m/magic.md) · [`rosser`](../q-r/rosser.md) · [`toeplitz`](../t-u/toeplitz.md) · [`wilkinson`](../v-w/wilkinson.md)
<!-- END GENERATED -->

Build the convolution operator matrix of a kernel vector.

## Details

- `convolution_matrix(a, n, mode?)` returns the `rows × n` matrix whose product with a length-`n` vector applies the 1-D convolution of `a` to it; `mode` selects the row range: `'full'` (default) gives `len(a)+n-1` rows, `'same'` gives `max(len(a), n)` centered rows, and `'valid'` gives `abs(len(a)-n)+1` rows with full overlap only.
- Entry `(i, j)` holds `a[i + offset - j]` where `mode` fixes `offset` (0, `floor((min(m,n)-1)/2)`, or `min(m,n)-1`).
- Complex kernel entries promote the result to `Complex` entries; `n` must be a positive integer and `a` non-empty and finite.

## Options

- `mode` — `'full'` (default), `'same'`, or `'valid'`.

## Examples

### Basic Examples

```ts
convolution_matrix([3, 4], 2); // => [[3, 0], [4, 3], [0, 4]]
```

### Scope

```ts
convolution_matrix([3, 4], 2, 'same'); // => [[3, 0], [4, 3]]
```

## See Also

[`convolutionMatrix`](convolutionMatrix.md) is the camel-case spelling, and [`conv`](../../../functions/typed/c-3/conv.md) computes the convolution sequence itself.
