# IntegrateChangeVariables

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/integration-transforms/change-variables.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/integration-transforms/change-variables.ts)

**Surfaces:** functions export

**Usage**

```ts
IntegrateChangeVariables(integral: SymInput, variables: string | readonly string[], transformations: string | readonly string[]): string
```

**See Also:** [`changeIntegrationVariable`](../c-1/changeIntegrationVariable.md) · [`integrateByParts`](integrateByParts.md)
<!-- END GENERATED -->

Change the variables of an unevaluated integral.

## Details

- `IntegrateChangeVariables(integral, variables, transformations)` rewrites the integral in the new variables and keeps it unevaluated.
- The integral is `integral(f, x, a, b)` or `integral(f, x, a, b, y, c, d)` with `x` outermost, or without bounds `integral(f, x, y)`.
- One variable: any transformation with a closed inverse on the range. Several variables: the transformation must give the old variables (`'x == r*cos(t)'`) or be linear in both; the new ranges are found for maps that act on each variable alone, for linear maps of the plane, and for polar and spherical coordinates over the plane, the space, a disc, a ball, or their parts.
- Throws a RangeError when the transformation is singular, the numbers of variables differ, or the new region is not of these kinds.

## Examples

### Basic Examples

```ts
IntegrateChangeVariables('integral(x*exp(x^2), x, 0, 2)', 'u', 'u == x^2'); // => 'integral(exp(u) / 2, u, 0, 4)'
```

## See Also

[`changeIntegrationVariable`](../c-1/changeIntegrationVariable.md), [`integrateByParts`](integrateByParts.md), [`DSolveChangeVariables`](../d-1/DSolveChangeVariables.md), [`symbolicIntegral`](../s-3/symbolicIntegral.md).
