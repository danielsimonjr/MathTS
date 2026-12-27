# lagrangeInterp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/interpolation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/interpolation.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
lagrangeInterp(coordinates: ScientificVector, values: ScientificVector, x: number): number
lagrangeInterp(coordinates: NumericOrUnitVector, values: NumericOrUnitVector, x: NumericOrUnit): NumericOrUnit
```

**See Also:** [`chebyshevFit`](../c-2/chebyshevFit.md) · [`cubicSpline`](../c-4/cubicSpline.md) · [`hermiteInterp`](../h-2/hermiteInterp.md) · [`legendreFit`](../l-2/legendreFit.md) · [`linearInterp`](../l-3/linearInterp.md) · [`newtonInterp`](../n-1/newtonInterp.md) · [`pchipInterp`](../p-1/pchipInterp.md) · [`polyFit`](../p-2/polyFit.md)
<!-- END GENERATED -->

Lagrange polynomial interpolation: the unique degree `n-1` polynomial through the samples.

## Details

- `xs`, `ys` — Sample abscissae and values.
- `x` — Evaluation point.
- Above the WASM threshold, divided differences and a Newton-form Horner evaluation run.

## Examples

### Basic Examples

```ts
lagrangeInterp([0, 1, 2], [0, 1, 4], 1.5); // => 2.25
```

## See Also

[`newtonInterp`](../n-1/newtonInterp.md) shares the Newton evaluation.
