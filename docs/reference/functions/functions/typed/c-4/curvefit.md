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

Least-squares fit of a parametric model to data (SciPy `curve_fit` style).

## Details

- `f` — Model `(parameters, x) => y`.
- `p0` — Parameter guess.
- `xs`, `ys` — Sample data.
- `options` — `{ sigma, bounds, fullOutput }` and Unit-aware forms.

## Examples

### Basic Examples

```ts
curvefit((a, x) => a[0] * Math.exp(a[1] * x), [1, 1], [0, 1], [1, 2]); // => [1, 2]
```

## See Also

[[`expfit`](../e-1/expfit.md)](../e-1/expfit.md), [[`logfit`](../l-4/logfit.md)](../l-4/logfit.md), and [[`powerfit`](../p-3/powerfit.md)](../p-3/powerfit.md) are the fixed models.
