# changeIntegrationVariable

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/integration-transforms/change-variables.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/integration-transforms/change-variables.ts)

**Surfaces:** functions export

**Usage**

```ts
changeIntegrationVariable(F: SymInput, old: SymInput, next: SymInput): string
```

**See Also:** [`IntegrateChangeVariables`](../i-1/IntegrateChangeVariables.md) · [`integrateByParts`](../i-1/integrateByParts.md)
<!-- END GENERATED -->

Integration by substitution in an unevaluated integral.

## Details

- `changeIntegrationVariable(F, old, next)` substitutes `old = next` in the integrals of `F`; `F` holds `integral(f, x)` or `integral(f, x, a, b)` (also `int(...)`).
- The new expression must hold one new variable; the limits move with the substitution.
- Throws a RangeError when `F` has no such integral, or the substitution has no closed inverse on the range.

## Examples

### Basic Examples

```ts
changeIntegrationVariable('integral(f(x + c), x, a, b)', 'x + c', 'x'); // => 'integral(f(x), x, a + c, b + c)'
changeIntegrationVariable('integral(cos(log(x)), x)', 'log(x)', 't'); // => 'integral(cos(t) * exp(t), t)'
```

## See Also

[`IntegrateChangeVariables`](../i-1/IntegrateChangeVariables.md), [`integrateByParts`](../i-1/integrateByParts.md), [`symbolicIntegral`](../s-3/symbolicIntegral.md).
