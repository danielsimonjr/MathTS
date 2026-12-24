# numberFieldFundamentalUnits

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/number-field.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/number-field.ts)

**Surfaces:** functions export

**Usage**

```ts
numberFieldFundamentalUnits(field: NumberFieldSpec): AlgebraicNumber[]
```

**See Also:** [`numberFieldClassNumber`](numberFieldClassNumber.md) · [`numberFieldDiscriminant`](numberFieldDiscriminant.md) · [`numberFieldIntegralBasis`](numberFieldIntegralBasis.md) · [`numberFieldNormRepresentatives`](numberFieldNormRepresentatives.md) · [`numberFieldRegulator`](numberFieldRegulator.md) · [`numberFieldRootsOfUnity`](numberFieldRootsOfUnity.md) · [`numberFieldSignature`](numberFieldSignature.md)
<!-- END GENERATED -->

Compute a system of fundamental units of a number field.

## Details

- `numberFieldFundamentalUnits(field)` returns `r1 + r2 - 1` units, where the Dirichlet unit rank comes from the field signature.
- It returns `[]` for `Q` and imaginary quadratic fields; a real quadratic field returns one unit `eps > 1` found from the periodic continued fraction.
- Fields of degree at least 3 with positive unit rank are not supported and throw `RangeError`.

## Examples

### Basic Examples

```ts
numberFieldFundamentalUnits([-2, 0, 1]).length; // => 1
numberFieldFundamentalUnits([1, 0, 1]).length; // => 0
```

### Scope

```ts
numberFieldFundamentalUnits([-5, 0, 1]).map((x) => algebraicNumberPolynomial(x, 'x')); // => ["1/2 + 1/2*x"]
```

## See Also

[`numberFieldRegulator`](numberFieldRegulator.md) for the logarithm of the fundamental unit, [`numberFieldSignature`](numberFieldSignature.md) for the unit rank, and [`numberFieldRootsOfUnity`](numberFieldRootsOfUnity.md) for the torsion units.
