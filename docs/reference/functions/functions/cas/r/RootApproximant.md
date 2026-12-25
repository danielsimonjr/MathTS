# RootApproximant

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/number-fields/number-field-forms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/number-fields/number-field-forms.ts)

**Surfaces:** functions export

**Usage**

```ts
RootApproximant(x: number | string | Complex, maxDegree = 8): AlgebraicRoot
```

**See Also:** [`IsolatingInterval`](../i-1/IsolatingInterval.md) · [`QuadraticIrrationalQ`](../p-q/QuadraticIrrationalQ.md) · [`ToNumberField`](../t-z/ToNumberField.md)
<!-- END GENERATED -->

The algebraic form of a decimal.

## Details

- `RootApproximant(value)` finds the algebraic number of lowest degree that a decimal matches, and returns it as a `Root` object with `.poly` (the integer minimal polynomial, lowest degree first), `.index`, `.degree` and `.isReal`.
- The number may also be given exactly, in which case it is reduced in place.

## Examples

### Basic Examples

```ts
RootApproximant('3.14626437').poly; // => [1, 0, -10, 0, 1]
```

## See Also

[`RootReduce`](RootReduce.md), [`IsolatingInterval`](../i-1/IsolatingInterval.md), [`ToNumberField`](../t-z/ToNumberField.md).
