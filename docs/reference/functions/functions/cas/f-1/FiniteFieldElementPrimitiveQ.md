# FiniteFieldElementPrimitiveQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/finite-fields/finite-field-maps.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/finite-fields/finite-field-maps.ts)

**Surfaces:** functions export

**Usage**

```ts
FiniteFieldElementPrimitiveQ(a: FiniteFieldValue): boolean
```

**See Also:** [`FiniteFieldElementNorm`](FiniteFieldElementNorm.md) · [`FiniteFieldElementTrace`](FiniteFieldElementTrace.md) · [`FiniteFieldEmbedding`](FiniteFieldEmbedding.md) · [`FiniteFieldIndex`](FiniteFieldIndex.md) · [`FrobeniusAutomorphism`](../f-2/FrobeniusAutomorphism.md) · [`FromFiniteField`](../f-2/FromFiniteField.md) · [`FromFiniteFieldIndex`](../f-2/FromFiniteFieldIndex.md) · [`ToFiniteField`](../t-z/ToFiniteField.md)
<!-- END GENERATED -->

Whether an element generates the multiplicative group of its field.

## Details

- `FiniteFieldElementPrimitiveQ(a)` is true when the multiplicative order of the element `a` is `p^d - 1`.

## Examples

### Basic Examples

```ts
FiniteFieldElementPrimitiveQ(FiniteField(3, 'x^2 + 1').element([1, 1])); // => true
FiniteFieldElementPrimitiveQ(FiniteField(3, 'x^2 + 1').element([0, 1])); // => false
```

## See Also

[`FiniteField`](FiniteField.md), [`FrobeniusAutomorphism`](../f-2/FrobeniusAutomorphism.md), [`FiniteFieldElementTrace`](FiniteFieldElementTrace.md).
