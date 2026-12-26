# algebraicNumberTrace

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/algebraic-number.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/algebraic-number.ts)

**Surfaces:** functions export

**Usage**

```ts
algebraicNumberTrace(x: AlgebraicInput): Fraction
```

**See Also:** [`algebraicIntegerQ`](algebraicIntegerQ.md) · [`algebraicNumber`](algebraicNumber.md) · [`algebraicNumberDenominator`](algebraicNumberDenominator.md) · [`algebraicNumberNorm`](algebraicNumberNorm.md) · [`algebraicNumberPolynomial`](algebraicNumberPolynomial.md) · [`algebraicUnitQ`](algebraicUnitQ.md) · [`isAlgebraicNumber`](../i-l/isAlgebraicNumber.md)
<!-- END GENERATED -->

Compute the exact field trace of an algebraic number over the rationals.

## Details

- `algebraicNumberTrace(x)` is the trace of the multiplication-by-`x` map on the number field `Q(theta)`.
- It is the sum of the conjugates in a Galois extension and equals twice the rational part for a quadratic field.
- For a rational value it returns that value; the result is an exact `Fraction`.

## Examples

### Basic Examples

```ts
algebraicNumberTrace(algebraicNumber([-2, 0, 1], [3, 2])).toString(); // => "6"
algebraicNumberTrace(new Fraction(5, 3)).toString(); // => "1.(6)"
```

### Properties and Relations

```ts
algebraicNumberTrace(algebraicNumber([-2, 0, 1], [1, 1])).toString(); // => "2"
```

## See Also

[`algebraicNumberNorm`](algebraicNumberNorm.md) for the norm, [`algebraicNumber`](algebraicNumber.md) for the input representation, and [`algebraicIntegerQ`](algebraicIntegerQ.md) for integrality.
