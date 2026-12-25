# ToNumberField

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/number-fields/number-field-forms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/number-fields/number-field-forms.ts)

**Surfaces:** functions export

**Usage**

```ts
ToNumberField(values: AlgebraicInputValue, theta?: AlgebraicInputValue): NumberFieldElement
ToNumberField(values: readonly AlgebraicInputValue[], theta?: AlgebraicInputValue): NumberFieldElement[]
ToNumberField(values: AlgebraicInputValue | readonly AlgebraicInputValue[], theta?: AlgebraicInputValue): NumberFieldElement | NumberFieldElement[]
```

**See Also:** [`IsolatingInterval`](../i-1/IsolatingInterval.md) · [`QuadraticIrrationalQ`](../p-q/QuadraticIrrationalQ.md) · [`RootApproximant`](../r/RootApproximant.md)
<!-- END GENERATED -->

An exact constant as an element of a number field.

## Details

- `ToNumberField(value)` rewrites an algebraic constant in the smallest number field that holds it: the result carries `type`, `minPoly` (the minimal polynomial, coefficients lowest degree first as exact fractions) and `coeffs` (the coefficients in the generator).
- Sums and products of radicals reduce into one field.

## Examples

### Basic Examples

```ts
ToNumberField('sqrt(2) + sqrt(3)').minPoly.map((f) => f.toString()); // => ['1', '0', '-10', '0', '1']
```

## See Also

[`RootReduce`](../r/RootReduce.md), [`IsolatingInterval`](../i-1/IsolatingInterval.md), [`RootApproximant`](../r/RootApproximant.md).
