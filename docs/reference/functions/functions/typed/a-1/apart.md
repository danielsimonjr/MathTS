# apart

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/algebra/polynomial-cas.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/algebra/polynomial-cas.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
apart(expr: string, variable?: string): string
```

**See Also:** [`cancel`](../c-1/cancel.md) · [`coefficientList`](../c-3/coefficientList.md) · [`degree`](../d-1/degree.md) · [`discriminant`](../d-1/discriminant.md) · [`factor`](../f-1/factor.md) · [`polyadd`](../p-2/polyadd.md) · [`polyder`](../p-2/polyder.md) · [`polymul`](../p-2/polymul.md)
<!-- END GENERATED -->

Partial fraction decomposition of a rational expression string.

## Details

- `expr` — Expression string with a ratio of polynomials.
- The result is a sum of simpler fractions whose denominators are the factors of the original denominator.

## Examples

### Basic Examples

```ts
apart('1/((x+1)*(x+2))'); // => '1/(x + 1) - 1/(x + 2)'
```

## See Also

[[`together`](../t-1/together.md)](../t-1/together.md) recombines a sum into one fraction.
