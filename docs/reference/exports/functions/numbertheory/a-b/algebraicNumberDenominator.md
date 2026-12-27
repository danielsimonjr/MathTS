# algebraicNumberDenominator

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/algebraic-number.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/algebraic-number.ts)

**Surfaces:** functions export

**Usage**

```ts
algebraicNumberDenominator(x: AlgebraicInput): bigint
```

**See Also:** [`algebraicIntegerQ`](algebraicIntegerQ.md) · [`algebraicNumber`](algebraicNumber.md) · [`algebraicNumberNorm`](algebraicNumberNorm.md) · [`algebraicNumberPolynomial`](algebraicNumberPolynomial.md) · [`algebraicNumberTrace`](algebraicNumberTrace.md) · [`algebraicUnitQ`](algebraicUnitQ.md) · [`isAlgebraicNumber`](../i-l/isAlgebraicNumber.md)
<!-- END GENERATED -->

Find the smallest positive integer multiplier that makes an algebraic number integral.

## Details

- `algebraicNumberDenominator(x)` returns the smallest `m > 0` such that `m · x` is an algebraic integer.
- For an `AlgebraicNumber` it is computed exactly from the denominators of the monic minimal polynomial; a rational `Fraction` returns its denominator.
- A safe integer number or any bigint has denominator 1; a non-finite number throws `RangeError`.

## Examples

### Basic Examples

```ts
algebraicNumberDenominator(new Fraction(3, 4)); // => 4n
algebraicNumberDenominator(algebraicNumber([-0.5, 0, 1])); // => 2n
```

### Scope

```ts
algebraicNumberDenominator(algebraicNumber([-1, -1, 1])); // => 1n
algebraicNumberDenominator(0.25); // => 4n
```

## See Also

[`algebraicIntegerQ`](algebraicIntegerQ.md) for the integrality test and [`algebraicNumber`](algebraicNumber.md) for the exact input representation.
