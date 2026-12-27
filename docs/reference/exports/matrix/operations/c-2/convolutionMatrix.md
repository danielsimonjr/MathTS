# convolutionMatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/special-matrices/matlab-constructors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/special-matrices/matlab-constructors.ts)

**Surfaces:** functions export

**Usage**

```ts
convolutionMatrix(a: ComplexVectorInput, n: number, mode?: ConvolutionMode): number[][] | Complex[][]
```

**See Also:** [`convolution_matrix`](convolution_matrix.md) · [`fiedlerCompanion`](../f-h/fiedlerCompanion.md) · [`fiedler_companion`](../f-h/fiedler_companion.md) · [`invpascal`](../i-j/invpascal.md) · [`magic`](../m/magic.md) · [`rosser`](../q-r/rosser.md) · [`toeplitz`](../t-u/toeplitz.md) · [`wilkinson`](../v-w/wilkinson.md)
<!-- END GENERATED -->

Snake-case partner of `convolution_matrix` (camelCase spelling).

## Details

- `convolutionMatrix(a, n, mode?)` is identical to `convolution_matrix`: the page [`convolution_matrix`](convolution_matrix.md) documents the shared behavior.

## Options

- The options of [`convolution_matrix`](convolution_matrix.md) apply unchanged.

## Examples

### Basic Examples

```ts
convolutionMatrix([3, 4], 2)[0]; // => [3, 0]
```

## See Also

[`convolution_matrix`](convolution_matrix.md) is the lower-case spelling, and [`conv`](../../../functions/typed/c-3/conv.md) in the `functions` package computes the convolution sequence itself.
