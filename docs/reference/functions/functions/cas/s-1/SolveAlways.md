# SolveAlways

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/polynomial-algebra/root-sum.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/polynomial-algebra/root-sum.ts)

**Surfaces:** functions export

**Usage**

```ts
SolveAlways(equations: string | readonly string[], vars: string | readonly string[]): Array<Record<string, string>>
```

**See Also:** [`RootSum`](../r/RootSum.md)
<!-- END GENERATED -->

Coefficients that make an identity hold.

## Details

- `SolveAlways(equation, variable)` solves for the parameter values that make the equation hold for every value of the variable, and returns one record per solution.

## Examples

### Basic Examples

```ts
SolveAlways('a*x + b == 2*x + 3', 'x'); // => [{ a: '2', b: '3' }]
```

## See Also

[`Solve`](Solve.md), [`PolynomialGCD`](../p-q/PolynomialGCD.md), [`GroebnerBasis`](../g-h/GroebnerBasis.md).
