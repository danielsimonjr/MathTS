# GreenFunction

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/differential-equations/green-function.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/differential-equations/green-function.ts)

**Surfaces:** functions export

**Usage**

```ts
GreenFunction(operator: string | readonly string[], unknown: string, region: ParameterRange | readonly ParameterRange[], source: string | number | readonly (string | number)[]): string
```

<!-- END GENERATED -->

The Green function of a linear differential operator.

## Details

- `GreenFunction(operator, unknown, region, source)` solves `L G = δ(x - s)` with the operator and the homogeneous conditions; `heaviside` marks the two sides of the source point in the result.
- One variable: boundary conditions at the ends, initial conditions at one end, or a bounded solution at an infinite end; the operator needs a closed-form homogeneous solution.
- Two variables: the heat operator `u_t - k*u_xx + c*u`, the wave operator `u_tt - c^2*u_xx` on the line and `t >= 0`, and the Laplace operator on the plane.
- `source` is the name of the source point, or one name or value for each variable; symbols count as positive and the source point lies inside the region.
- Throws a RangeError when there is no Green function (a homogeneous solution meets all conditions) or no closed form.

## Examples

### Basic Examples

```ts
GreenFunction(["-u''(x)", 'u(0) = 0', 'u(1) = 0'], 'u(x)', ['x', 0, 1], 's'); // => '(s - s * x) * heaviside(x - s) + (x - s * x) * heaviside(s - x)'
```

## See Also

[`DSolve`](../d-1/DSolve.md), [`DEigensystem`](../d-1/DEigensystem.md), [`DSolveValue`](../d-1/DSolveValue.md).
