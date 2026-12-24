# numberFieldRegulator

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/number-field.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/number-field.ts)

**Surfaces:** functions export

**Usage**

```ts
numberFieldRegulator(field: NumberFieldSpec): number
```

**See Also:** [`numberFieldClassNumber`](numberFieldClassNumber.md) · [`numberFieldDiscriminant`](numberFieldDiscriminant.md) · [`numberFieldFundamentalUnits`](numberFieldFundamentalUnits.md) · [`numberFieldIntegralBasis`](numberFieldIntegralBasis.md) · [`numberFieldNormRepresentatives`](numberFieldNormRepresentatives.md) · [`numberFieldRootsOfUnity`](numberFieldRootsOfUnity.md) · [`numberFieldSignature`](numberFieldSignature.md)
<!-- END GENERATED -->

Compute the regulator of a number field from its fundamental unit.

## Details

- `numberFieldRegulator(field)` returns `R_K`; it is 1 when the unit rank is zero, including `Q` and imaginary quadratic fields.
- For a real quadratic field it returns `ln(eps)`, where `eps > 1` is the fundamental unit; the logarithm is computed without overflow for large bigint coordinates.
- Higher-degree fields with positive unit rank are not supported and throw `RangeError`.

## Examples

### Basic Examples

```ts
numberFieldRegulator([1, 0, 1]); // => 1
numberFieldRegulator([-5, 0, 1]); // => 0.48121182505960347
```

### Scope

```ts
numberFieldRegulator([-2, 0, 1]); // => 0.8813735870195429
```

## See Also

[`numberFieldClassNumber`](numberFieldClassNumber.md), [`numberFieldSignature`](numberFieldSignature.md) for the unit rank, and [`numberFieldFundamentalUnits`](numberFieldFundamentalUnits.md) when present.
