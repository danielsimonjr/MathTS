# IsolatingInterval

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/number-fields/number-field-forms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/number-fields/number-field-forms.ts)

**Surfaces:** functions export

**Usage**

```ts
IsolatingInterval(value: AlgebraicInputValue, width?: number | Fraction): readonly [Fraction, Fraction] | IsolatingRectangle
```

**See Also:** [`QuadraticIrrationalQ`](../p-q/QuadraticIrrationalQ.md) · [`RootApproximant`](../r/RootApproximant.md) · [`ToNumberField`](../t-z/ToNumberField.md)
<!-- END GENERATED -->

An interval with rational ends that holds an algebraic number and no other conjugate.

## Details

- `IsolatingInterval(value, width?)` returns `[lo, hi]` of exact rational ends with `hi - lo <= 1` for a real algebraic number (equal ends for a rational one), and the corners `[[re, im], [re, im]]` of a rectangle for a number that is not real.
- `value` is an algebraic constant as for `ToNumberField`; `width` caps the interval length (or the rectangle side length).
- `RootPoly([c0, c1, ...], k)`-style roots of a minimal polynomial each isolate into their own interval.

## Examples

### Basic Examples

```ts
const p = IsolatingInterval('sqrt(2)', 0.01);
[p[0].numerator, p[0].denominator, p[1].numerator, p[1].denominator]; // => [181n, 128n, 91n, 64n]
```

## See Also

[`RootApproximant`](../r/RootApproximant.md), [`ToNumberField`](../t-z/ToNumberField.md), [`QuadraticIrrationalQ`](../p-q/QuadraticIrrationalQ.md).
