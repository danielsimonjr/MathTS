# algebraicNumberNorm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/algebraic-number.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/algebraic-number.ts)

**Surfaces:** functions export

**Usage**

```ts
algebraicNumberNorm(x: AlgebraicInput): Fraction
```

**See Also:** [`algebraicIntegerQ`](algebraicIntegerQ.md) · [`algebraicNumber`](algebraicNumber.md) · [`algebraicNumberDenominator`](algebraicNumberDenominator.md) · [`algebraicNumberPolynomial`](algebraicNumberPolynomial.md) · [`algebraicNumberTrace`](algebraicNumberTrace.md) · [`algebraicUnitQ`](algebraicUnitQ.md) · [`isAlgebraicNumber`](../i-l/isAlgebraicNumber.md)
<!-- END GENERATED -->

Compute the exact field norm of an algebraic number over the rationals.

## Details

- `algebraicNumberNorm(x)` is the determinant of the multiplication-by-`x` map on the number field `Q(theta)`.
- For an algebraic number in a quadratic field this is the product of the conjugates; for a rational value it returns that value.
- The result is a `Fraction`, so it is exact even for large coefficients.

## Examples

### Basic Examples

```ts
algebraicNumberNorm(algebraicNumber([-2, 0, 1], [1, 1])).toString(); // => "-1"
algebraicNumberNorm(7).toString(); // => "7"
```

### Properties and Relations

```ts
algebraicNumberNorm(algebraicNumber([-2, 0, 1], [3, 2])).toString(); // => "1"
```

## See Also

[`algebraicNumberTrace`](algebraicNumberTrace.md) for the trace, [`algebraicUnitQ`](algebraicUnitQ.md) for the norm `±1` test, and [`algebraicNumber`](algebraicNumber.md) for the input representation.
