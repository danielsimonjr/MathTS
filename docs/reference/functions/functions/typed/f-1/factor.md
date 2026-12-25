# factor

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/algebra/polynomial-cas.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/algebra/polynomial-cas.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
factor(expr: string): string
```

**See Also:** [`apart`](../a-1/apart.md) · [`cancel`](../c-1/cancel.md) · [`coefficientList`](../c-3/coefficientList.md) · [`degree`](../d-1/degree.md) · [`discriminant`](../d-1/discriminant.md) · [`polyadd`](../p-2/polyadd.md) · [`polyder`](../p-2/polyder.md) · [`polymul`](../p-2/polymul.md)
<!-- END GENERATED -->

Factor an expression string, using rational roots, monomial difference of squares, and common-integer-factor extraction.

## Details

- `expr` — Expression string.
- An expression with no rational roots and no common factor returns unchanged.

## Examples

### Basic Examples

```ts
factor('x^2 - 1'); // => '(x - 1)*(x + 1)'
```

## See Also

[[`expand`](../e-1/expand.md)](../e-1/expand.md) is the inverse direction, [[`cancel`](../c-1/cancel.md)](../c-1/cancel.md) removes common factors.
