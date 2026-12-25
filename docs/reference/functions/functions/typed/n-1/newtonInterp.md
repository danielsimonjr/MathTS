# newtonInterp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/interpolation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/interpolation.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
newtonInterp(coordinates: ScientificVector, values: ScientificVector, x: number): number
newtonInterp(coordinates: NumericOrUnitVector, values: NumericOrUnitVector, x: NumericOrUnit): NumericOrUnit
```

**See Also:** [`chebyshevFit`](../c-2/chebyshevFit.md) · [`cubicSpline`](../c-4/cubicSpline.md) · [`hermiteInterp`](../h-2/hermiteInterp.md) · [`lagrangeInterp`](../l-1/lagrangeInterp.md) · [`legendreFit`](../l-2/legendreFit.md) · [`linearInterp`](../l-3/linearInterp.md) · [`pchipInterp`](../p-1/pchipInterp.md) · [`polyFit`](../p-2/polyFit.md)
<!-- END GENERATED -->

Newton-form polynomial interpolation by divided differences.

## Details

- `xs`, `ys` — Sample abscissae and values.
- `x` — Evaluation point; the Newton basis runs through Horner's method.

## Examples

### Basic Examples

```ts
newtonInterp([0, 1, 2], [0, 1, 4], 1.5); // => 2.25
```

## See Also

[`lagrangeInterp`](../l-1/lagrangeInterp.md) is the same polynomial read differently.
