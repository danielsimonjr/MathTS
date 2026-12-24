# numberFieldClassNumber

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/number-field.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/number-field.ts)

**Surfaces:** functions export

**Usage**

```ts
numberFieldClassNumber(field: NumberFieldSpec): number
```

**See Also:** [`numberFieldDiscriminant`](numberFieldDiscriminant.md) · [`numberFieldFundamentalUnits`](numberFieldFundamentalUnits.md) · [`numberFieldIntegralBasis`](numberFieldIntegralBasis.md) · [`numberFieldNormRepresentatives`](numberFieldNormRepresentatives.md) · [`numberFieldRegulator`](numberFieldRegulator.md) · [`numberFieldRootsOfUnity`](numberFieldRootsOfUnity.md) · [`numberFieldSignature`](numberFieldSignature.md)
<!-- END GENERATED -->

Compute the ideal class number of a quadratic number field.

## Details

- `numberFieldClassNumber(field)` returns `h_K`, the number of ideal classes of the ring of integers of `K`.
- For an imaginary quadratic field it counts reduced positive-definite primitive forms; for a real quadratic field it counts reduced indefinite form cycles, adjusted from narrow to wide classes.
- The field is given by a squarefree defining polynomial in ascending order or by an `AlgebraicNumber`; unsupported higher-degree fields throw `RangeError`.

## Examples

### Basic Examples

```ts
numberFieldClassNumber([1, 0, 1]); // => 1
numberFieldClassNumber([5, 0, 1]); // => 2
```

### Scope

```ts
numberFieldClassNumber([23, 0, 1]); // => 3
```

## See Also

[`numberFieldDiscriminant`](numberFieldDiscriminant.md), [`numberFieldIntegralBasis`](numberFieldIntegralBasis.md), and [`numberFieldRegulator`](numberFieldRegulator.md) for related field invariants.
