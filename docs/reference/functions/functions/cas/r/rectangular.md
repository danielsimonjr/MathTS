# rectangular

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/expression-forms/rectangular-form.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/expression-forms/rectangular-form.ts)

**Surfaces:** functions export

**Usage**

```ts
rectangular(expr: SymInput): string
```

<!-- END GENERATED -->

The rectangular form of a complex expression.

## Details

- `rectangular(expr)` rewrites the complex expression with real and imaginary parts collected (`a + b*i`).

## Examples

### Basic Examples

```ts
rectangular('3 + 2*i'); // => '3 + 2*i'
```

### See Also

`[explicit](../e/explicit.md)`, `[decomp](../d-2/decomp.md)`, `[simplifyFraction](../s-1/simplifyFraction.md)`
