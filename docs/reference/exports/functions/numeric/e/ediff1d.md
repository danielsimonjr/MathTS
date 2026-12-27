# ediff1d

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/differentiation/finite-diff-nd.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/differentiation/finite-diff-nd.ts)

**Surfaces:** functions export

**Usage**

```ts
ediff1d(ary: NDNumericInput, toEndOrOpts?: number | NDNumericInput | Ediff1dOptions | null, toBeginArg?: number | NDNumericInput | null): number[]
```

<!-- END GENERATED -->

Consecutive differences of a flattened array (NumPy `ediff1d`).

## Details

- `ediff1d(ary)` flattens the input row-major to 1-D and returns the differences of consecutive elements; N-D arrays, TypedArrays and matrices are all accepted.
- `ediff1d(ary, toEndOrOpts, toBeginArg?)` accepts positional `toEnd`/`toBegin` scalars or arrays, or the options form `{ toBegin, toEnd }`, which extends the differences with a prefix and a suffix.
- A scalar input flattens to one element, so its difference list is just the extensions.

## Examples

### Basic Examples

```ts
ediff1d([1, 2, 4, 7, 0]); // => [1, 2, 3, -7]
```

Prefix and suffix extensions:

```ts
ediff1d(
  [
    [1, 2],
    [4, 7],
  ],
  { toBegin: -9, toEnd: [99] }
); // => [-9, 1, 2, 3, 99]
```

## See Also

The finite-difference grids of [`del2`](../d/del2.md) and [`differentiate`](../d/differentiate.md) reuse the same difference idea on fields.
