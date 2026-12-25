# DifferenceQuotient

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/recurrences/difference-operators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/recurrences/difference-operators.ts)

**Surfaces:** functions export

**Usage**

```ts
DifferenceQuotient(expr: string, x: string, h: number | string = 'h', order = 1): string
```

**See Also:** [`DifferenceDelta`](DifferenceDelta.md)
<!-- END GENERATED -->

The difference quotient of an expression.

## Details

- `DifferenceQuotient(expr, x, h?, order?)` returns `(f(x + h) - f(x))/h`; the factor `h` is cancelled for a rational function.
- `h` is a name, an expression or a number other than 0 (default `'h'`); `order` repeats the difference (default 1).

## Examples

### Basic Examples

```ts
DifferenceQuotient('(x^2 - 1)/2', 'x'); // => 'h/2 + x'
```

## See Also

[`DifferenceDelta`](DifferenceDelta.md), [`D`](D.md), `limit.
