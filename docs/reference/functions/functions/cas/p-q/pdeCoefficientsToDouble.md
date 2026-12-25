# pdeCoefficientsToDouble

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/differential-equations/pde-coefficients.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/differential-equations/pde-coefficients.ts)

**Surfaces:** functions export

**Usage**

```ts
pdeCoefficientsToDouble(coefficients: PdeCoefficients, parameters: Readonly<Record<string, number>> = {}): PdeCoefficients<NumericPdeCoefficient>
```

**See Also:** [`pdeCoefficients`](pdeCoefficients.md)
<!-- END GENERATED -->

Numeric PDE coefficients.

## Details

- `pdeCoefficientsToDouble(coeffs)` turns the symbolic coefficient record of `pdeCoefficients` into numbers, ready for the finite-element solvers.

## Examples

### Basic Examples

```ts
pdeCoefficientsToDouble(pdeCoefficients('-diff(u(x,t), x, 2) + sin(x)', 'u(x,t)', ['x', 't'])).m; // => 0
```

## See Also

[`pdeCoefficients`](pdeCoefficients.md), [`NDSolveValue`](../n-o/NDSolveValue.md), [`adaptmesh`](../../pde/a-d/adaptmesh.md).
