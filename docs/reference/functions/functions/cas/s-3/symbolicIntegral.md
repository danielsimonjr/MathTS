# symbolicIntegral

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/integration/symbolic-integral.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/integration/symbolic-integral.ts)

**Surfaces:** functions export

**Usage**

```ts
symbolicIntegral(expr: string, variable = 'x', lower?: SymInput, upper?: SymInput): string
```

<!-- END GENERATED -->

The closed-form integral of an expression.

## Details

- `symbolicIntegral(integrand, variable?, a?, b?)` computes the antiderivative, or the definite integral over `[a, b]`, in closed form.

## Examples

### Basic Examples

```ts
symbolicIntegral('x^2', 'x'); // => '(x)^3 / 3'
```

### See Also

`[integrate](../i-1/integrate.md)`, `[symbolicSum](symbolicSum.md)`, `[AsymptoticIntegrate](../a-1/AsymptoticIntegrate.md)`
