# integrateByParts

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/integration-transforms/change-variables.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/integration-transforms/change-variables.ts)

**Surfaces:** functions export

**Usage**

```ts
integrateByParts(F: SymInput, du: SymInput): string
```

**See Also:** [`IntegrateChangeVariables`](IntegrateChangeVariables.md) · [`changeIntegrationVariable`](../c-1/changeIntegrationVariable.md)
<!-- END GENERATED -->

Integration by parts in an unevaluated integral.

## Details

- `integrateByParts(F, u)` moves one factor of the integrand to the `u` side: `F` holds `integral(f, x)` or `integral(f, x, a, b)`, and `u` names the factor to differentiate.

## Examples

### Basic Examples

```ts
integrateByParts('integrate(x*exp(x), x)', 'exp(x)'); // => 'x * exp(x) - integral(exp(x), x)'
```

### See Also

`[changeIntegrationVariable](../c-1/changeIntegrationVariable.md)`, `[IntegrateChangeVariables](IntegrateChangeVariables.md)`, `[symbolicIntegral](../s-3/symbolicIntegral.md)`
