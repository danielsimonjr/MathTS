# FiniteFieldElementNorm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/finite-fields/finite-field-maps.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/finite-fields/finite-field-maps.ts)

**Surfaces:** functions export

**Usage**

```ts
FiniteFieldElementNorm(a: FiniteFieldValue): number | bigint
FiniteFieldElementNorm(a: FiniteFieldValue, k: number): FiniteFieldValue
FiniteFieldElementNorm(a: FiniteFieldValue, k?: number): number | bigint | FiniteFieldValue
```

**See Also:** [`FiniteFieldElementPrimitiveQ`](FiniteFieldElementPrimitiveQ.md) · [`FiniteFieldElementTrace`](FiniteFieldElementTrace.md) · [`FiniteFieldEmbedding`](FiniteFieldEmbedding.md) · [`FiniteFieldIndex`](FiniteFieldIndex.md) · [`FrobeniusAutomorphism`](../f-2/FrobeniusAutomorphism.md) · [`FromFiniteField`](../f-2/FromFiniteField.md) · [`FromFiniteFieldIndex`](../f-2/FromFiniteFieldIndex.md) · [`ToFiniteField`](../t-z/ToFiniteField.md)
<!-- END GENERATED -->

The norm of an element of a finite field.

## Details

- `FiniteFieldElementNorm(a, k?)` gives the product of the conjugates of the element `a`: an integer from 0 to `p - 1` without `k`, and an element of the subfield with `p^k` elements when `k` divides the field degree.

## Examples

### Basic Examples

```ts
FiniteFieldElementNorm(FiniteField(3, 'x^2 + 1').element([1, 1])); // => 2
```

## See Also

[`FiniteFieldElementTrace`](FiniteFieldElementTrace.md), [`FiniteFieldEmbedding`](FiniteFieldEmbedding.md), [`FrobeniusAutomorphism`](../f-2/FrobeniusAutomorphism.md).
