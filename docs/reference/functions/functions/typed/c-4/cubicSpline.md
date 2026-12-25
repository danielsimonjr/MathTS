# cubicSpline

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/interpolation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/interpolation.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
cubicSpline(coordinates: ScientificVector, values: ScientificVector, bcType?: CubicSplineBC | CubicSplineOptions): (x: number) => number
cubicSpline(coordinates: readonly UnitInstance[], values: readonly UnitInstance[], bcType?: CubicSplineBC | CubicSplineOptions): (x: UnitInstance) => UnitInstance
cubicSpline(coordinates: NumericOrUnitVector, values: NumericOrUnitVector, bcType?: CubicSplineBC | CubicSplineOptions): (x: NumericOrUnit) => NumericOrUnit
```

**See Also:** [`chebyshevFit`](../c-2/chebyshevFit.md) · [`hermiteInterp`](../h-2/hermiteInterp.md) · [`lagrangeInterp`](../l-1/lagrangeInterp.md) · [`legendreFit`](../l-2/legendreFit.md) · [`linearInterp`](../l-3/linearInterp.md) · [`newtonInterp`](../n-1/newtonInterp.md) · [`pchipInterp`](../p-1/pchipInterp.md) · [`polyFit`](../p-2/polyFit.md)
<!-- END GENERATED -->
