# DSolveChangeVariables

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/differential-equations/change-ode-variables.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/differential-equations/change-ode-variables.ts)

**Surfaces:** functions export

**Usage**

```ts
DSolveChangeVariables(equations: string | readonly string[], unknown: string, next: string, transformation: string | readonly string[]): string
```

<!-- END GENERATED -->

Rewrite a differential equation in new variables.

## Details

- `DSolveChangeVariables(equations, unknown, next, transformation)` substitutes new variables, such as `'x = exp(t)'`, `'t = log(x)'`, or a list of plane-polar relations; a relation for the unknown, such as `'y = x*u'`, changes it too.
- Returns the equation and its conditions with `== 0` or the value on the right, joined by ', '.
- Conditions at points are supported for one variable.
- Throws a RangeError when the relations do not give the old variables as functions of the new ones, when the numbers of old and new variables differ, or when the new names collide with the old ones.

## Examples

### Basic Examples

```ts
DSolveChangeVariables("x^2*y''(x) + x*y'(x) + y(x) = 0", 'y(x)', 'u(t)', 'x = exp(t)'); // => 'diff(u(t), t, 2) + u(t) == 0'
```

## See Also

[`DSolve`](DSolve.md), [`IntegrateChangeVariables`](../i-1/IntegrateChangeVariables.md), [`DSolveValue`](DSolveValue.md).
