# FromFiniteField

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/finite-fields/finite-field-maps.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/finite-fields/finite-field-maps.ts)

**Surfaces:** functions export

**Usage**

```ts
FromFiniteField(a: FiniteFieldValue): number | bigint
FromFiniteField(a: FiniteFieldValue, variable: string): string
FromFiniteField(a: readonly FiniteFieldValue[]): Array<number | bigint>
FromFiniteField(a: readonly FiniteFieldValue[], variable: string): string[]
FromFiniteField(a: FiniteFieldValue | readonly FiniteFieldValue[], variable?: string): number | bigint | string | Array<number | bigint | string>
```

**See Also:** [`FiniteFieldElementNorm`](../f-1/FiniteFieldElementNorm.md) · [`FiniteFieldElementPrimitiveQ`](../f-1/FiniteFieldElementPrimitiveQ.md) · [`FiniteFieldElementTrace`](../f-1/FiniteFieldElementTrace.md) · [`FiniteFieldEmbedding`](../f-1/FiniteFieldEmbedding.md) · [`FiniteFieldIndex`](../f-1/FiniteFieldIndex.md) · [`FrobeniusAutomorphism`](FrobeniusAutomorphism.md) · [`FromFiniteFieldIndex`](FromFiniteFieldIndex.md) · [`ToFiniteField`](../t-z/ToFiniteField.md)
<!-- END GENERATED -->

Elements of a finite field as integers or as polynomials.

## Details

- `FromFiniteField(a, variable?)` converts an element, or a list of elements of one field, back out: an integer from 0 to `p - 1` when the element lies in the prime field and no variable is named, and a polynomial in `variable` otherwise.

## Examples

### Basic Examples

```ts
FromFiniteField(FiniteField(5, 'x^2 + 2').element([3, 4]), 't'); // => '4*t + 3'
FromFiniteField(FiniteField(5, 'x^2 + 2').element(3)); // => 3
```

## See Also

[`ToFiniteField`](../t-z/ToFiniteField.md), [`FiniteFieldIndex`](../f-1/FiniteFieldIndex.md), [`FromFiniteFieldIndex`](FromFiniteFieldIndex.md).
