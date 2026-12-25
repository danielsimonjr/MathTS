# pdeCoefficients

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/differential-equations/pde-coefficients.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/differential-equations/pde-coefficients.ts)

**Surfaces:** functions export

**Usage**

```ts
pdeCoefficients(equations: string | readonly string[], functions: string | readonly string[], options: PdeCoefficientsOptions = {}): PdeCoefficients
```

**See Also:** [`pdeCoefficientsToDouble`](pdeCoefficientsToDouble.md)
<!-- END GENERATED -->

The coefficients of a PDE for the finite-element solvers.

## Details

- `pdeCoefficients(expr, unknown, coords)` extracts the `{ m, d, c, a, f }` coefficients of the PDE in the unknown `u(x, t)`, for the coordinate names; `time` names the evolution variable.
- A missing term has the coefficient `'0'`.

## Examples

### Basic Examples

```ts
pdeCoefficients('-diff(u(x,t), x, 2) + sin(x)', 'u(x,t)', ['x', 't']).f; // => '-sin(x)'
```

## See Also

[`pdeCoefficientsToDouble`](pdeCoefficientsToDouble.md), [`NDSolveValue`](../n-o/NDSolveValue.md), [`DSolveChangeVariables`](../d-1/DSolveChangeVariables.md).
