# numer

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/expression-forms/rational-parts.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/expression-forms/rational-parts.ts)

**Surfaces:** functions export

**Usage**

```ts
numer(expr: SymInput): string
```

**See Also:** [`denom`](../d-2/denom.md)
<!-- END GENERATED -->

The numerator of a rational expression.

## Details

- `numer(expr)` returns the numerator as text after reducing the rational expression. Use `numden` to retrieve both parts together.

## Examples

### Basic Examples

```ts
numer('x^2/(x + 1)'); // => 'x^2'
```

### Properties and Relations

Adding two fractions can produce a numerator smaller than their unreduced sum.

```ts
numer('1/3 + 1/6'); // => '1'
numden('1/3 + 1/6'); // => ['1', '2']
```

## See Also

[`denom`](../d-2/denom.md), [`numden`](numden.md), [`partialFractionElements`](../p-q/partialFractionElements.md).
