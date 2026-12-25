# FiniteFieldIndex

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/finite-fields/finite-field-maps.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/finite-fields/finite-field-maps.ts)

**Surfaces:** functions export

**Usage**

```ts
FiniteFieldIndex(a: FiniteFieldValue): number | bigint
```

**See Also:** [`FiniteFieldElementNorm`](FiniteFieldElementNorm.md) · [`FiniteFieldElementPrimitiveQ`](FiniteFieldElementPrimitiveQ.md) · [`FiniteFieldElementTrace`](FiniteFieldElementTrace.md) · [`FiniteFieldEmbedding`](FiniteFieldEmbedding.md) · [`FrobeniusAutomorphism`](../f-2/FrobeniusAutomorphism.md) · [`FromFiniteField`](../f-2/FromFiniteField.md) · [`FromFiniteFieldIndex`](../f-2/FromFiniteFieldIndex.md) · [`ToFiniteField`](../t-z/ToFiniteField.md)
<!-- END GENERATED -->

The index of an element in its field.

## Details

- `FiniteFieldIndex(a)` maps an element to its index: in the polynomial representation `c0 + c1*g + c2*g^2 + ...` maps to `c0 + c1*p + c2*p^2 + ...`; in the exponential representation 0 has index 0 and `g^k` has index `k + 1` for `k` from 0 to `p^d - 2`.
- Returns a number, or a bigint above 2^53 - 1.

## Examples

### Basic Examples

```ts
FiniteFieldIndex(FiniteField(5, 'x^2 + 2').element([3, 4])); // => 23
```

## See Also

[`FromFiniteFieldIndex`](../f-2/FromFiniteFieldIndex.md), [`ToFiniteField`](../t-z/ToFiniteField.md), [`FromFiniteField`](../f-2/FromFiniteField.md).
