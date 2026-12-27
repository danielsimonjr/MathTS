# algebraicNumber

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/algebraic-number.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/algebraic-number.ts)

**Surfaces:** functions export

**Usage**

```ts
algebraicNumber(minPoly: readonly RationalCoeff[], coeffs?: readonly RationalCoeff[]): AlgebraicNumber
```

**See Also:** [`algebraicIntegerQ`](algebraicIntegerQ.md) · [`algebraicNumberDenominator`](algebraicNumberDenominator.md) · [`algebraicNumberNorm`](algebraicNumberNorm.md) · [`algebraicNumberPolynomial`](algebraicNumberPolynomial.md) · [`algebraicNumberTrace`](algebraicNumberTrace.md) · [`algebraicUnitQ`](algebraicUnitQ.md) · [`isAlgebraicNumber`](../i-l/isAlgebraicNumber.md)
<!-- END GENERATED -->

Construct an exact algebraic number in a number field defined by a polynomial.

## Details

- `algebraicNumber(minPoly, coeffs)` builds a value in `Q(theta)`, where `minPoly` lists coefficients in ascending power order `[a0, a1, ..., ad]`.
- With `coeffs` omitted the result is the generator `theta` for degree at least 2, or the rational root `-a0/a1` for degree 1.
- When `coeffs` is given, `[c0, c1, ...]` denotes `c0 + c1·theta + c2·theta^2 + ...`; the polynomial is normalized to be monic.
- Non-array coefficients throw `TypeError`; a polynomial of degree below 1 throws `RangeError`.

## Examples

### Basic Examples

```ts
algebraicNumberPolynomial(algebraicNumber([-2, 0, 1], [3, 2]), 'x'); // => "3 + 2*x"
algebraicNumberPolynomial(algebraicNumber([-1, -1, 1]), 'x'); // => "x"
```

### Scope

```ts
algebraicNumberPolynomial(algebraicNumber([-3, 2]), 'x'); // => "3/2"
```

## See Also

[`algebraicNumberPolynomial`](algebraicNumberPolynomial.md) for the coordinates in the power basis, [`algebraicIntegerQ`](algebraicIntegerQ.md) for integrality, and [`algebraicNumberNorm`](algebraicNumberNorm.md) and [`algebraicNumberTrace`](algebraicNumberTrace.md) for field invariants.
