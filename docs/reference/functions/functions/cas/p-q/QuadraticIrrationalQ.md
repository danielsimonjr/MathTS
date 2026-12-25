# QuadraticIrrationalQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/number-fields/number-field-forms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/number-fields/number-field-forms.ts)

**Surfaces:** functions export

**Usage**

```ts
QuadraticIrrationalQ(value: AlgebraicInputValue): boolean
```

**See Also:** [`IsolatingInterval`](../i-1/IsolatingInterval.md) · [`RootApproximant`](../r/RootApproximant.md) · [`ToNumberField`](../t-z/ToNumberField.md)
<!-- END GENERATED -->

Whether an exact constant is a quadratic irrational.

## Details

- `QuadraticIrrationalQ(value)` is true for an exact constant that satisfies a quadratic equation with rational coefficients and is not rational — for example `sqrt(2)` or `1 + sqrt(5)/2`.
- The input is exact text; decimals are not accepted here.

## Examples

### Basic Examples

```ts
QuadraticIrrationalQ('sqrt(2)'); // => true
QuadraticIrrationalQ('1 + sqrt(5)/2'); // => true
```

## See Also

[`IsolatingInterval`](../i-1/IsolatingInterval.md), [`RootApproximant`](../r/RootApproximant.md), [`RootReduce`](../r/RootReduce.md).
