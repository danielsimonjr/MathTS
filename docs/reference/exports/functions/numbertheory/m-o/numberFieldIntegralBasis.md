# numberFieldIntegralBasis

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/number-field.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/number-field.ts)

**Surfaces:** functions export

**Usage**

```ts
numberFieldIntegralBasis(field: NumberFieldSpec): AlgebraicNumber[]
```

**See Also:** [`numberFieldClassNumber`](numberFieldClassNumber.md) · [`numberFieldDiscriminant`](numberFieldDiscriminant.md) · [`numberFieldFundamentalUnits`](numberFieldFundamentalUnits.md) · [`numberFieldNormRepresentatives`](numberFieldNormRepresentatives.md) · [`numberFieldRegulator`](numberFieldRegulator.md) · [`numberFieldRootsOfUnity`](numberFieldRootsOfUnity.md) · [`numberFieldSignature`](numberFieldSignature.md)
<!-- END GENERATED -->

Compute an integral basis of the ring of integers of a number field.

## Details

- `numberFieldIntegralBasis(field)` returns `d = [K:Q]` algebraic integers that form a basis of `O_K`.
- Quadratic fields use a closed form: the second basis element is `(1 + sqrt(d))/2` when the discriminant is 1 modulo 4 and `sqrt(d)` otherwise.
- Higher degrees use Zassenhaus Round 2; the field must be given by a squarefree defining polynomial or an `AlgebraicNumber`.

## Examples

### Basic Examples

```ts
numberFieldIntegralBasis([-5, 0, 1]).map((x) => algebraicNumberPolynomial(x, 'x')); // => ["1", "1/2 + 1/2*x"]
numberFieldIntegralBasis([-2, 0, 1]).map((x) => algebraicNumberPolynomial(x, 'x')); // => ["1", "x"]
```

### Scope

```ts
numberFieldIntegralBasis([1, 0, 1]).map((x) => algebraicNumberPolynomial(x, 'x')); // => ["1", "x"]
```

## See Also

[`numberFieldDiscriminant`](numberFieldDiscriminant.md) for the discriminant that selects the quadratic basis and [`algebraicNumberPolynomial`](../a-b/algebraicNumberPolynomial.md) for displaying the basis elements.
