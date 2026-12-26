# stmak

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/splines-and-interpolation/tpaps-rbf.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/splines-and-interpolation/tpaps-rbf.ts)

**Surfaces:** functions export

**Usage**

```ts
stmak(centers: readonly (readonly number[])[] | SplineVectorInput, coefs: SplineVectorInput | readonly (readonly number[])[], type: STBasisType = 'tp00', interv?: readonly [number, number][]): STForm
```

**See Also:** [`tpaps`](../t-w/tpaps.md)
<!-- END GENERATED -->

Scattered-translates form constructor (MATLAB `stmak`).

## Details

- `stmak(centers, coefs, type?, interv?)` assembles the `st` structure of a thin-plate-spline translate expansion: center points, the scalar or vector coefficients, the basis type `'tp00'` (default), `'tp10'`, `'tp01'` or `'tp'`, and the optional domain intervals.
- `coefs` must carry one value per center (or `dim + 1` more per MATLAB's polynomial tail), or the call throws.

## Examples

### Basic Examples

Three centers with six scalar coefficients:

```ts
stmak(
  [
    [0, 0],
    [1, 0],
    [0, 1],
  ],
  [0, 0, 0, 1, 2, 3],
  'tp00'
);
// => { form: 'st', centers: [[0, 0], [1, 0], [0, 1]], coefs: [0, 0, 0, 1, 2, 3], ncenters: 3, number: 6, dim: 1, type: 'tp00', interv: [[0, 1], [0, 1]] }
```

## See Also

[`tpaps`](../t-w/tpaps.md) of the same module fits this form to scattered data.
