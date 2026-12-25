# FrobeniusAutomorphism

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/finite-fields/finite-field-maps.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/finite-fields/finite-field-maps.ts)

**Surfaces:** functions export

**Usage**

```ts
FrobeniusAutomorphism(a: FiniteFieldValue, k = 1): FiniteFieldValue
```

**See Also:** [`FiniteFieldElementNorm`](../f-1/FiniteFieldElementNorm.md) · [`FiniteFieldElementPrimitiveQ`](../f-1/FiniteFieldElementPrimitiveQ.md) · [`FiniteFieldElementTrace`](../f-1/FiniteFieldElementTrace.md) · [`FiniteFieldEmbedding`](../f-1/FiniteFieldEmbedding.md) · [`FiniteFieldIndex`](../f-1/FiniteFieldIndex.md) · [`FromFiniteField`](FromFiniteField.md) · [`FromFiniteFieldIndex`](FromFiniteFieldIndex.md) · [`ToFiniteField`](../t-z/ToFiniteField.md)
<!-- END GENERATED -->

The Frobenius map of a finite field.

## Details

- `FrobeniusAutomorphism(a, k?)` applies the Frobenius automorphism `a^(p^k)` to the element `a` of a field with characteristic `p`; `k` applies it `k` times (default 1), and a negative `k` applies the inverse.
- The result is an element of the same field.

## Examples

### Basic Examples

```ts
FrobeniusAutomorphism(FiniteField(2, 3).element(2)).toString(); // => 'g^2'
```

## See Also

[`FiniteFieldElementTrace`](../f-1/FiniteFieldElementTrace.md), [`FiniteFieldElementNorm`](../f-1/FiniteFieldElementNorm.md), [`FiniteFieldEmbedding`](../f-1/FiniteFieldEmbedding.md).
