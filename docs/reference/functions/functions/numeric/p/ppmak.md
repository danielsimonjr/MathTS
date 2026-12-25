# ppmak

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/splines-and-interpolation/ppoly.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/splines-and-interpolation/ppoly.ts)

**Surfaces:** functions export

**Usage**

```ts
ppmak(breaks: SplineVectorInput, coefs: readonly (readonly number[])[] | readonly number[], d?: number): PPForm
ppmak(breaks: readonly [SplineVectorInput, SplineVectorInput], coefs: readonly (readonly (readonly (readonly number[])[])[])[]): PPForm2D
ppmak(breaks: SplineVectorInput | readonly [SplineVectorInput, SplineVectorInput], coefs: | readonly (readonly number[])[] | readonly number[] | readonly (readonly (readonly (readonly number[])[])[])[], d?: number): PPForm | PPForm2D
```

**See Also:** [`mkpp`](../m/mkpp.md) · [`ppval`](ppval.md) · [`unmkpp`](../t-w/unmkpp.md)
<!-- END GENERATED -->

Curve Fitting Toolbox pp-form constructor (MATLAB `ppmak`).

## Details

- `ppmak(breaks, coefs, d?)` assembles the univariate pp form from the break vector and the stacked coefficient matrix — `d` names the target dimension so a `[d * L, k]` stack maps to a vector-valued form; the bivariate call takes `[breaksX, breaksY]` and the 4-D coefficient tensor.
- The constructor rejects inconsistent coefficient shapes, so a wrong stack fails loudly.

## Examples

### Basic Examples

A vector-valued piecewise form:

```ts
ppmak([0, 1, 2], [1, 0, 0, 1, 0, 1], 3); // => { form: 'pp', breaks: [0, 1, 2], coefs: [[1], [0], [0], [1], [0], [1]], pieces: 2, order: 1, dim: 3 }
```

## See Also

`unmkpp` reads the form back, and `mkpp` is the plain-matrix builder.
