# FiniteFieldElementTrace

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/finite-fields/finite-field-maps.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/finite-fields/finite-field-maps.ts)

**Surfaces:** functions export

**Usage**

```ts
FiniteFieldElementTrace(a: FiniteFieldValue): number | bigint
FiniteFieldElementTrace(a: FiniteFieldValue, k: number): FiniteFieldValue
FiniteFieldElementTrace(a: FiniteFieldValue, k?: number): number | bigint | FiniteFieldValue
```

**See Also:** [`FiniteFieldElementNorm`](FiniteFieldElementNorm.md) · [`FiniteFieldElementPrimitiveQ`](FiniteFieldElementPrimitiveQ.md) · [`FiniteFieldEmbedding`](FiniteFieldEmbedding.md) · [`FiniteFieldIndex`](FiniteFieldIndex.md) · [`FrobeniusAutomorphism`](../f-2/FrobeniusAutomorphism.md) · [`FromFiniteField`](../f-2/FromFiniteField.md) · [`FromFiniteFieldIndex`](../f-2/FromFiniteFieldIndex.md) · [`ToFiniteField`](../t-z/ToFiniteField.md)
<!-- END GENERATED -->

The trace of an element of a finite field.

## Details

- `FiniteFieldElementTrace(a, k?)` gives the sum of the conjugates of the element `a`: an integer from 0 to `p - 1` without `k`, and an element of the subfield with `p^k` elements when `k` divides the field degree.

## Examples

### Basic Examples

```ts
FiniteFieldElementTrace(FiniteField(3, 'x^2 + 1').element([1, 1])); // => 2
```

## See Also

[`FiniteFieldElementNorm`](FiniteFieldElementNorm.md), [`FrobeniusAutomorphism`](../f-2/FrobeniusAutomorphism.md), [`FiniteFieldEmbedding`](FiniteFieldEmbedding.md).
