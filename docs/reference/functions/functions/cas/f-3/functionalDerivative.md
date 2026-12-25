# functionalDerivative

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/variational-calculus/total-derivative.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/variational-calculus/total-derivative.ts)

**Surfaces:** functions export

**Usage**

```ts
functionalDerivative(f: SymInput, y: string): string
functionalDerivative(f: SymInput, y: readonly string[]): string[]
functionalDerivative(f: SymInput, y: string | readonly string[]): string | string[]
```

**See Also:** [`Dt`](../d-1/Dt.md)
<!-- END GENERATED -->

The left side of the Euler–Lagrange equation.

## Details

- `functionalDerivative(f, y)` gives `∂f/∂y - d/dx ∂f/∂y' + d²/dx² ∂f/∂y'' - ...` for the Lagrange density `f` of `y(x)`; `y` is the function such as `'y(x)'` or `'u(x, t)'`, or a list of functions for one derivative each.
- The density can also hold `y''(x)`; higher orders follow the same pattern.
- Throws a RangeError when `y` is not a call of a function of plain variables.

## Examples

### Basic Examples

```ts
functionalDerivative('m*diff(x(t), t)^2/2 - k*x(t)^2/2', 'x(t)'); // => '-m * diff(x(t), t, 2) - k * x(t)'
```

## See Also

[`Dt`](../d-1/Dt.md), [`daeFunction`](../d-1/daeFunction.md), [`D`](../d-1/D.md).
