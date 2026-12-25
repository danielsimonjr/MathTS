# ToFiniteField

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/finite-fields/finite-field-maps.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/finite-fields/finite-field-maps.ts)

**Surfaces:** functions export

**Usage**

```ts
ToFiniteField(value: FiniteFieldSource, field: FiniteFieldObject, variable?: string): FiniteFieldValue
ToFiniteField(value: readonly FiniteFieldSource[], field: FiniteFieldObject, variable?: string): FiniteFieldValue[]
ToFiniteField(value: FiniteFieldSource | readonly FiniteFieldSource[], field: FiniteFieldObject, variable?: string): FiniteFieldValue | FiniteFieldValue[]
```

**See Also:** [`FiniteFieldElementNorm`](../f-1/FiniteFieldElementNorm.md) · [`FiniteFieldElementPrimitiveQ`](../f-1/FiniteFieldElementPrimitiveQ.md) · [`FiniteFieldElementTrace`](../f-1/FiniteFieldElementTrace.md) · [`FiniteFieldEmbedding`](../f-1/FiniteFieldEmbedding.md) · [`FiniteFieldIndex`](../f-1/FiniteFieldIndex.md) · [`FrobeniusAutomorphism`](../f-2/FrobeniusAutomorphism.md) · [`FromFiniteField`](../f-2/FromFiniteField.md) · [`FromFiniteFieldIndex`](../f-2/FromFiniteFieldIndex.md)
<!-- END GENERATED -->

Integers and polynomials as elements of a finite field.

## Details

- `ToFiniteField(value, field, variable?)` converts an integer, a fraction, or text that holds the generator under the name `variable`, to an element of `field`.
- Throws a RangeError when the characteristic divides a denominator, or when the text holds another symbol.

## Examples

### Basic Examples

```ts
ToFiniteField('1/2', FiniteField(7, 2)).toString(); // => '4'
ToFiniteField('t^2 + 3*t', FiniteField(7, 2), 't').toString(); // => '2*g + 4'
```

## See Also

[`FromFiniteField`](../f-2/FromFiniteField.md), [`FiniteFieldIndex`](../f-1/FiniteFieldIndex.md), [`FrobeniusAutomorphism`](../f-2/FrobeniusAutomorphism.md).
