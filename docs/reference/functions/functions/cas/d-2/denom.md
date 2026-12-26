# denom

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/expression-forms/rational-parts.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/expression-forms/rational-parts.ts)

**Surfaces:** functions export

**Usage**

```ts
denom(expr: SymInput): string
```

**See Also:** [`numer`](../n-o/numer.md)
<!-- END GENERATED -->

The denominator of a rational expression.

## Details

- `denom(expr)` returns the denominator as symbolic text. A polynomial with integer coefficients has denominator `'1'`.

## Examples

### Basic Examples

```ts
denom('(x^2 + 1)/(x - 1)'); // => 'x - 1'
```

### Scope

An expression can have an implicit denominator.

```ts
denom('x + 2'); // => '1'
```

## See Also

[`numer`](../n-o/numer.md), [`numden`](../n-o/numden.md), [`simplifyFraction`](../s-1/simplifyFraction.md).
