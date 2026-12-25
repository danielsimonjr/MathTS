# together

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/algebra/polynomial-cas.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/algebra/polynomial-cas.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
together(expr: string): string
```

**See Also:** [`apart`](../a-1/apart.md) · [`cancel`](../c-1/cancel.md) · [`coefficientList`](../c-3/coefficientList.md) · [`degree`](../d-1/degree.md) · [`discriminant`](../d-1/discriminant.md) · [`factor`](../f-1/factor.md) · [`polyadd`](../p-2/polyadd.md) · [`polyder`](../p-2/polyder.md)
<!-- END GENERATED -->

Combine a sum of rational expressions into a single fraction.

## Details

- `expr` — Expression string.
- The result is one fraction with the combined denominator.

## Examples

### Basic Examples

```ts
together('1/x + 1/y'); // => '(x + y)/(x*y)'
```

## See Also

[[`apart`](../a-1/apart.md)](../a-1/apart.md) splits a fraction in the other direction.
