# curvefit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/numeric/curve-fitting.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/numeric/curve-fitting.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
curvefit(f: CurveModel, xs: ScientificVector, ys: ScientificVector, p0: number[], opts?: CurvefitOptions & { fullOutput?: false; }): number[]
curvefit(f: CurveModel, xs: ScientificVector, ys: ScientificVector, p0: ScientificVector, opts: CurvefitOptions & { fullOutput: true; }): CurveFitResult
curvefit(f: CurveModel, xs: ScientificVector, ys: ScientificVector, p0: VectorMatrix, opts?: CurvefitOptions & { fullOutput?: false; }): OutputMatrix
curvefit(f: CurveModel, xs: ScientificVector, ys: ScientificVector, p0: ScientificVector, opts?: CurvefitOptions & { fullOutput?: false; }): number[] | OutputMatrix
curvefit(f: (x: UnitInstance, params: UnitInstance[]) => UnitInstance, xs: readonly UnitInstance[], ys: readonly UnitInstance[], p0: readonly UnitInstance[]): UnitInstance[]
curvefit(f: UnitCurveModel, xs: NumericOrUnitVector, ys: NumericOrUnitVector, p0: NumericOrUnitVector, opts?: UnitCurvefitOptions & { fullOutput?: false; }): NumericOrUnit[] | OutputMatrix
curvefit(f: UnitCurveModel, xs: NumericOrUnitVector, ys: NumericOrUnitVector, p0: NumericOrUnitVector, opts: UnitCurvefitOptions & { fullOutput: true; }): UnitCurveFitResult
```

**See Also:** [`expfit`](../e-1/expfit.md) · [`logfit`](../l-4/logfit.md) · [`powerfit`](../p-3/powerfit.md)
<!-- END GENERATED -->
