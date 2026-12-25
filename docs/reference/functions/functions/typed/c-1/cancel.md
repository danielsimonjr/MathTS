# cancel

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/algebra/polynomial-cas.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/algebra/polynomial-cas.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
cancel(expr: string): string
```

**See Also:** [`apart`](../a-1/apart.md) · [`coefficientList`](../c-3/coefficientList.md) · [`degree`](../d-1/degree.md) · [`discriminant`](../d-1/discriminant.md) · [`factor`](../f-1/factor.md) · [`polyadd`](../p-2/polyadd.md) · [`polyder`](../p-2/polyder.md) · [`polymul`](../p-2/polymul.md)
<!-- END GENERATED -->

Cancel common polynomial factors of a rational expression, leaving a reduced form.

## Details

- `expr` — Expression string such as `'6/4'`, `'(2/3)/(4/9)'`, `'(x^2-1)/(x-1)'`.
- When numerator and denominator share no non-trivial factor, the expression returns unchanged.

## Examples

### Basic Examples

```ts
cancel('(x^2 - 1)/(x - 1)'); // => 'x + 1'
cancel('6/4'); // => '3/2'
```

## See Also

[[`together`](../t-1/together.md)](../t-1/together.md) is the inverse direction, [[`factor`](../f-1/factor.md)](../f-1/factor.md) factors an expression.
