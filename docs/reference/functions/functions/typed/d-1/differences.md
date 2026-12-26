# differences

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/algebra/finite-differences.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/algebra/finite-differences.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
differences(input: number[], orderOrOpts?: number | DifferencesOptions): number[]
differences(input: VectorMatrix, orderOrOpts?: number | DifferencesOptions): OutputMatrix
differences(input: NDNumericInput, orderOrOpts?: number | DifferencesOptions, axis?: number): NDNumericArray | OutputMatrix
```

<!-- END GENERATED -->

Discrete finite differences of a 1-D or N-D array, mirroring `numpy.diff`.

## Details

- `arr` — 1-D or N-D numeric input: array, TypedArray, or Matrix.
- `nOrOpts` — Difference order `n` (default 1), or an object `{ n, axis, prepend, append }` with the full `numpy.diff` options.
- `axis` — Axis for positional form, negative axes supported.
- The result has the same axes with each reduced axis shorter by `n`. A 1-D Matrix input keeps its row- or column-vector storage when no `axis` option is given.

## Examples

### Basic Examples

```ts
differences([1, 4, 9, 16]); // => [3, 5, 7]
differences([1, 4, 9, 16], 2); // => [2, 2]
differences([1, 2, 4, 7], { prepend: 0, append: 10 }); // => [1, 1, 2, 3, 3]
```

## See Also

[`diff`](../../factories/d-h/diff.md) computes first differences along a chosen dimension.
