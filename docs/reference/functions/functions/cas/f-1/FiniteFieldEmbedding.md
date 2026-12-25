# FiniteFieldEmbedding

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/finite-fields/finite-field-maps.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/finite-fields/finite-field-maps.ts)

**Surfaces:** functions export

**Usage**

```ts
FiniteFieldEmbedding(source: FiniteFieldObject, target: FiniteFieldObject): FiniteFieldEmbeddingMap
FiniteFieldEmbedding(source: FiniteFieldValue, target: FiniteFieldValue): FiniteFieldEmbeddingMap
FiniteFieldEmbedding(source: FiniteFieldObject | FiniteFieldValue, target: FiniteFieldObject | FiniteFieldValue): FiniteFieldEmbeddingMap
```

**See Also:** [`FiniteFieldElementNorm`](FiniteFieldElementNorm.md) · [`FiniteFieldElementPrimitiveQ`](FiniteFieldElementPrimitiveQ.md) · [`FiniteFieldElementTrace`](FiniteFieldElementTrace.md) · [`FiniteFieldIndex`](FiniteFieldIndex.md) · [`FrobeniusAutomorphism`](../f-2/FrobeniusAutomorphism.md) · [`FromFiniteField`](../f-2/FromFiniteField.md) · [`FromFiniteFieldIndex`](../f-2/FromFiniteFieldIndex.md) · [`ToFiniteField`](../t-z/ToFiniteField.md)
<!-- END GENERATED -->

An embedding of a finite field into a larger one.

## Details

- `FiniteFieldEmbedding(F1, F2)` gives a function on the elements of the smaller field `F1`; it maps the generator of `F1` to the root of its field polynomial in `F2` with the smallest index in the polynomial representation.
- `FiniteFieldEmbedding(e1, e2)` gives the embedding that maps the element `e1` to `e2`; `e1` must generate its field, and both elements must share a minimal polynomial.
- The returned function carries the properties `source`, `target` and `image`.

## Examples

### Basic Examples

```ts
const embed = FiniteFieldEmbedding(FiniteField(2, 2), FiniteField(2, 4));
embed(FiniteField(2, 2).element(2)).toString(); // => 'g^2 + g'
```

## See Also

[`FiniteField`](FiniteField.md), [`FrobeniusAutomorphism`](../f-2/FrobeniusAutomorphism.md), [`FromFiniteField`](../f-2/FromFiniteField.md).
