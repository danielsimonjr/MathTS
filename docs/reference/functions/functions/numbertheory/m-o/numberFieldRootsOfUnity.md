# numberFieldRootsOfUnity

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/number-field.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/number-field.ts)

**Surfaces:** functions export

**Usage**

```ts
numberFieldRootsOfUnity(field: NumberFieldSpec): AlgebraicNumber[]
```

**See Also:** [`numberFieldClassNumber`](numberFieldClassNumber.md) · [`numberFieldDiscriminant`](numberFieldDiscriminant.md) · [`numberFieldFundamentalUnits`](numberFieldFundamentalUnits.md) · [`numberFieldIntegralBasis`](numberFieldIntegralBasis.md) · [`numberFieldNormRepresentatives`](numberFieldNormRepresentatives.md) · [`numberFieldRegulator`](numberFieldRegulator.md) · [`numberFieldSignature`](numberFieldSignature.md)
<!-- END GENERATED -->

Return every root of unity contained in a number field.

## Details

- `numberFieldRootsOfUnity(field)` returns the roots of unity as `AlgebraicNumber` values.
- A field with a real embedding contains only `1` and `-1`; `Q(i)` has four and `Q(sqrt(-3))` has six.
- Cyclotomic fields `Q(zeta_m)` contain all `lcm(2, m)` roots of unity.

## Examples

### Basic Examples

```ts
numberFieldRootsOfUnity([1, 0, 1]).length; // => 4
numberFieldRootsOfUnity([3, 0, 1]).length; // => 6
```

### Scope

```ts
numberFieldRootsOfUnity([-2, 0, 1]).length; // => 2
numberFieldRootsOfUnity([1, 1, 1, 1, 1]).length; // => 10
```

## See Also

[`rootOfUnityQ`](../r-t/rootOfUnityQ.md) for testing one algebraic number and [`numberFieldSignature`](numberFieldSignature.md) for the real embeddings that restrict the roots.
