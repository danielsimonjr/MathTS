# algebraicIntegerQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/algebraic-number.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/algebraic-number.ts)

**Surfaces:** functions export

**Usage**

```ts
algebraicIntegerQ(x: unknown): boolean
```

**See Also:** [`algebraicNumber`](algebraicNumber.md) · [`algebraicNumberDenominator`](algebraicNumberDenominator.md) · [`algebraicNumberNorm`](algebraicNumberNorm.md) · [`algebraicNumberPolynomial`](algebraicNumberPolynomial.md) · [`algebraicNumberTrace`](algebraicNumberTrace.md) · [`algebraicUnitQ`](algebraicUnitQ.md) · [`isAlgebraicNumber`](../i-l/isAlgebraicNumber.md)
<!-- END GENERATED -->

Test whether a value is an algebraic integer.

## Details

- `algebraicIntegerQ(x)` is true when `x` is a root of a monic polynomial with integer coefficients.
- For an `AlgebraicNumber` it checks that the monic minimal polynomial over `Q` has integer coefficients.
- Numbers are algebraic integers exactly when integral; `Fraction` requires denominator 1; `Complex` requires integer real and imaginary parts (Gaussian integer); other types return false.

## Examples

### Basic Examples

```ts
algebraicIntegerQ(algebraicNumber([-1, -1, 1])); // => true
algebraicIntegerQ(algebraicNumber([-2, 0, 1], [0.5, 0.5])); // => false
```

### Scope

```ts
algebraicIntegerQ(5); // => true
algebraicIntegerQ(new Fraction(3, 2)); // => false
```

### Properties and Relations

```ts
algebraicIntegerQ(new Complex(1, 2)); // => true
```

## See Also

[`algebraicNumber`](algebraicNumber.md) for the exact algebraic value, [`algebraicNumberDenominator`](algebraicNumberDenominator.md) for the multiplier that clears denominators, and [`algebraicUnitQ`](algebraicUnitQ.md) for units.
