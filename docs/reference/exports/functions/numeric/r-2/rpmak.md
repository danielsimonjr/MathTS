# rpmak

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/splines-and-interpolation/matlab-forms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/splines-and-interpolation/matlab-forms.ts)

**Surfaces:** functions export

**Usage**

```ts
rpmak(breaks: SplineVectorInput, coefs: readonly (readonly number[])[], d?: number): RPForm
```

**See Also:** [`csaps`](../c-1/csaps.md) · [`cscvn`](../c-1/cscvn.md) · [`rscvn`](rscvn.md) · [`rsmak`](rsmak.md)
<!-- END GENERATED -->

Rational pp-form constructor (MATLAB `rpmak`).

## Details

- `rpmak(breaks, coefs, d?)` assembles the `rp` form: the homogeneous coefficient matrix stacks `(d + 1)` rows per piece — the numerator polynomials and, as the last row of each piece, the shared denominator polynomial.
- The dimension `d` infers from the row count when omitted; the shape mismatch throws.

## Examples

### Basic Examples

The rational `x / (1 + x)` on `[0, 1]`:

```ts
rpmak(
  [0, 1],
  [
    [1, 0],
    [1, 1],
  ],
  1
); // => { form: 'rp', breaks: [0, 1], coefs: [[1, 0], [1, 1]], pieces: 1, order: 2, dim: 1 }
```

## See Also

[`ppmak`](../p/ppmak.md) builds the polynomial form, and [`fnval`](../f-2/fnval.md) evaluates the rational one.
