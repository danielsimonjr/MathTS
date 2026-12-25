# hermiteInterp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/interpolation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/interpolation.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
hermiteInterp(coordinates: ScientificVector, values: ScientificVector, derivatives: ScientificVector, x: number): number
hermiteInterp(coordinates: NumericOrUnitVector, values: NumericOrUnitVector, derivatives: NumericOrUnitVector, x: NumericOrUnit): NumericOrUnit
```

**See Also:** [`chebyshevFit`](../c-2/chebyshevFit.md) · [`cubicSpline`](../c-4/cubicSpline.md) · [`lagrangeInterp`](../l-1/lagrangeInterp.md) · [`legendreFit`](../l-2/legendreFit.md) · [`linearInterp`](../l-3/linearInterp.md) · [`newtonInterp`](../n-1/newtonInterp.md) · [`pchipInterp`](../p-1/pchipInterp.md) · [`polyFit`](../p-2/polyFit.md)
<!-- END GENERATED -->

Hermite interpolation matching values and first derivatives at each point.

## Details

- `xs`, `ys`, `derivatives` — Sample abscissae, values, and derivative values (Units supported).

## Examples

### Basic Examples

```ts
hermiteInterp([0, 1], [0, 1], [1, 1], 0.5); // => 0.5
```

## See Also

[[`pchip`](../p-1/pchip.md)](../p-1/pchip.md) derives the slopes instead of taking them.
