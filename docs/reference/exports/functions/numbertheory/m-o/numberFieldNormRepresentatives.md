# numberFieldNormRepresentatives

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/number-field.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/number-field.ts)

**Surfaces:** functions export

**Usage**

```ts
numberFieldNormRepresentatives(field: NumberFieldSpec, m: number | bigint): AlgebraicNumber[]
```

**See Also:** [`numberFieldClassNumber`](numberFieldClassNumber.md) · [`numberFieldDiscriminant`](numberFieldDiscriminant.md) · [`numberFieldFundamentalUnits`](numberFieldFundamentalUnits.md) · [`numberFieldIntegralBasis`](numberFieldIntegralBasis.md) · [`numberFieldRegulator`](numberFieldRegulator.md) · [`numberFieldRootsOfUnity`](numberFieldRootsOfUnity.md) · [`numberFieldSignature`](numberFieldSignature.md)
<!-- END GENERATED -->

List non-associate algebraic integers of a given exact field norm.

## Details

- `numberFieldNormRepresentatives(field, m)` returns one representative from each associate class of algebraic integers with norm `m`.
- Associate classes are taken modulo units of norm `+1`; an empty list means that no element has the requested norm.
- The target `m` can be a safe-number integer or a bigint; a zero target returns the zero element.

## Examples

### Basic Examples

```ts
numberFieldNormRepresentatives([1, 0, 1], 5).length; // => 2
numberFieldNormRepresentatives([1, 0, 1], 3).length; // => 0
```

### Scope

```ts
numberFieldNormRepresentatives([-2, 0, 1], -1).map((x) => algebraicNumberPolynomial(x, 'x')); // => ["-7 - 5*x"]
```

## See Also

[`algebraicNumberNorm`](../a-b/algebraicNumberNorm.md) for the norm of one element, [`numberFieldRegulator`](numberFieldRegulator.md) for units, and [`numberFieldIntegralBasis`](numberFieldIntegralBasis.md) for the maximal order.
