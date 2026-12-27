# numberFieldSignature

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/number-field.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/number-field.ts)

**Surfaces:** functions export

**Usage**

```ts
numberFieldSignature(field: NumberFieldSpec): [number, number]
```

**See Also:** [`numberFieldClassNumber`](numberFieldClassNumber.md) · [`numberFieldDiscriminant`](numberFieldDiscriminant.md) · [`numberFieldFundamentalUnits`](numberFieldFundamentalUnits.md) · [`numberFieldIntegralBasis`](numberFieldIntegralBasis.md) · [`numberFieldNormRepresentatives`](numberFieldNormRepresentatives.md) · [`numberFieldRegulator`](numberFieldRegulator.md) · [`numberFieldRootsOfUnity`](numberFieldRootsOfUnity.md)
<!-- END GENERATED -->

Compute the real and complex embedding signature of a number field.

## Details

- `numberFieldSignature(field)` returns `[r1, r2]`, where `r1` counts real embeddings and `r2` counts conjugate pairs of complex embeddings.
- The signature satisfies `r1 + 2·r2 = [K:Q]` and is computed with exact rational Sturm sequences.
- The defining polynomial must be squarefree; a repeated factor throws `RangeError`.

## Examples

### Basic Examples

```ts
numberFieldSignature([-2, 0, 1]); // => [2, 0]
numberFieldSignature([1, 0, 1]); // => [0, 1]
```

### Scope

```ts
numberFieldSignature([-2, 0, 0, 1]); // => [1, 1]
numberFieldSignature([1, 1, 1, 1, 1]); // => [0, 2]
```

## See Also

[`numberFieldDiscriminant`](numberFieldDiscriminant.md) for the discriminant and [`numberFieldRegulator`](numberFieldRegulator.md) for the unit rank `r1 + r2 - 1`.
