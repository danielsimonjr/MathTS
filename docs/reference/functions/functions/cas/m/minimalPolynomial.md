# minimalPolynomial

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-core/advanced.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-core/advanced.ts)

**Surfaces:** functions export

**Usage**

```ts
minimalPolynomial(expr: string, varName: string): string | null
```

**See Also:** [`asymptotic`](../a-2/asymptotic.md) · [`curl`](../c-2/curl.md) · [`groebnerBasis`](../g-h/groebnerBasis-2.md) · [`odeGeneral`](../n-o/odeGeneral.md) · [`piecewise`](../p-q/piecewise.md)
<!-- END GENERATED -->

The minimal polynomial of a constant.

## Details

- `minimalPolynomial(expr, variable)` returns the lowest-degree integer polynomial in `variable` that the constant satisfies, or `null` when none is found.
- An exact input uses the exact path; a decimal input searches the rational and low-degree algebraic forms.

## Examples

### Basic Examples

```ts
minimalPolynomial('sqrt(2)', 'x'); // => 'x^2 - 2'
minimalPolynomial('1.618033988749895', 'x'); // => 'x^2 - x - 1'
```

## See Also

[`RootReduce`](../r/RootReduce.md), [`ToNumberField`](../t-z/ToNumberField.md), [`FactorSquareFreeList`](../f-1/FactorSquareFreeList.md).
