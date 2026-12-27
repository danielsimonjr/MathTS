# numberFieldDiscriminant

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/number-field.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/number-field.ts)

**Surfaces:** functions export

**Usage**

```ts
numberFieldDiscriminant(field: NumberFieldSpec): bigint
```

**See Also:** [`numberFieldClassNumber`](numberFieldClassNumber.md) · [`numberFieldFundamentalUnits`](numberFieldFundamentalUnits.md) · [`numberFieldIntegralBasis`](numberFieldIntegralBasis.md) · [`numberFieldNormRepresentatives`](numberFieldNormRepresentatives.md) · [`numberFieldRegulator`](numberFieldRegulator.md) · [`numberFieldRootsOfUnity`](numberFieldRootsOfUnity.md) · [`numberFieldSignature`](numberFieldSignature.md)
<!-- END GENERATED -->

Compute the exact discriminant of a number field.

## Details

- `numberFieldDiscriminant(field)` returns `det(Tr(wi·wj))` over an integral basis of the ring of integers as an exact bigint.
- For quadratic fields it returns the field discriminant `d_K`; higher degrees use the Round 2 maximal-order computation.
- The defining polynomial must be squarefree; `Q` has discriminant 1.

## Examples

### Basic Examples

```ts
numberFieldDiscriminant([-5, 0, 1]); // => 5n
numberFieldDiscriminant([-2, 0, 1]); // => 8n
```

### Scope

```ts
numberFieldDiscriminant([-2, 0, 0, 1]); // => -108n
numberFieldDiscriminant([1, 0, 1]); // => -4n
```

## See Also

[`numberFieldIntegralBasis`](numberFieldIntegralBasis.md) for the basis behind the determinant and [`numberFieldSignature`](numberFieldSignature.md) for the real and complex embeddings.
