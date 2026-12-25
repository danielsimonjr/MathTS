# FromFiniteFieldIndex

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/finite-fields/finite-field-maps.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/finite-fields/finite-field-maps.ts)

**Surfaces:** functions export

**Usage**

```ts
FromFiniteFieldIndex(index: number | bigint, field: FiniteFieldObject): FiniteFieldValue
FromFiniteFieldIndex(index: readonly (number | bigint)[], field: FiniteFieldObject): FiniteFieldValue[]
FromFiniteFieldIndex(index: number | bigint | readonly (number | bigint)[], field: FiniteFieldObject): FiniteFieldValue | FiniteFieldValue[]
```

**See Also:** [`FiniteFieldElementNorm`](../f-1/FiniteFieldElementNorm.md) · [`FiniteFieldElementPrimitiveQ`](../f-1/FiniteFieldElementPrimitiveQ.md) · [`FiniteFieldElementTrace`](../f-1/FiniteFieldElementTrace.md) · [`FiniteFieldEmbedding`](../f-1/FiniteFieldEmbedding.md) · [`FiniteFieldIndex`](../f-1/FiniteFieldIndex.md) · [`FrobeniusAutomorphism`](FrobeniusAutomorphism.md) · [`FromFiniteField`](FromFiniteField.md) · [`ToFiniteField`](../t-z/ToFiniteField.md)
<!-- END GENERATED -->

The element of a field with an index.

## Details

- `FromFiniteFieldIndex(index, field)` builds the element of `field` with the given index, the inverse of `FiniteFieldIndex`; the index is an integer from 0 to `p^d - 1`, or a list of them for several elements.

## Examples

### Basic Examples

```ts
FromFiniteFieldIndex(23, FiniteField(5, 'x^2 + 2')).toString(); // => '4*g + 3'
```

## See Also

[`FiniteFieldIndex`](../f-1/FiniteFieldIndex.md), [`ToFiniteField`](../t-z/ToFiniteField.md), [`FromFiniteField`](FromFiniteField.md).
