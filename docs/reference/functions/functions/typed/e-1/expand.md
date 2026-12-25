# expand

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/algebra/expressions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/algebra/expressions.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
expand(expr: string): string
```

**See Also:** [`collect`](../c-3/collect.md) · [`variables`](../u-v/variables.md)
<!-- END GENERATED -->

Expand an expression string by distributing multiplication over addition; polynomials are expanded exactly with like terms collected.

## Details

- `expr` — Expression string.
- A polynomial in one or more variables (integer powers, no function calls, division only by numeric constants) is expanded exactly and written in canonical form: descending lexicographic order, first variable most significant, no unit coefficients.
- A constant factor (`pi`, `e`, or a call free of variables such as `sqrt(2)`) counts as one opaque factor that sorts before the variables.
- A polynomial above the degree limit (1000) or with more than 10000 terms throws a `RangeError` at once.
- Everything else (a call containing a variable, non-integer exponents, division by a variable) is distributed without collecting like terms.

## Examples

### Basic Examples

```ts
expand('(a+b)*(c+d)'); // => 'a*c + a*d + b*c + b*d'
expand('(x+1)^3'); // => 'x^3 + 3*x^2 + 3*x + 1'
expand('(x+y)*(x-y)'); // => 'x^2 - y^2'
```

## See Also

[[`collect`](../c-3/collect.md)](../c-3/collect.md) groups terms by a variable, and [[`factor`](../f-1/factor.md)](../f-1/factor.md) factors instead of expanding.
