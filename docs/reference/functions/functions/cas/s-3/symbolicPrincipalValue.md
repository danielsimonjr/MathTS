# symbolicPrincipalValue

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/expression-forms/symbolic-principal-value.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/expression-forms/symbolic-principal-value.ts)

**Surfaces:** functions export

**Usage**

```ts
symbolicPrincipalValue(expr: SymInput, variable: string, a: SymInput, b: SymInput): string
```

<!-- END GENERATED -->

The Cauchy principal value.

## Details

- `symbolicPrincipalValue(expr, variable, a, b)` computes the principal value over `[a, b]`, symmetric about each interior pole, when it exists.
- Throws a RangeError when the principal value does not exist, and NoClosedFormError when no exact form is found.

## Examples

### Basic Examples

```ts
symbolicPrincipalValue('1/x', 'x', -1, 1); // => '0'
```

### See Also

`[contourIntegrate](../c-2/contourIntegrate.md)`, `[ResidueSum](../r/ResidueSum.md)`, `[symbolicIntegral](symbolicIntegral.md)`
