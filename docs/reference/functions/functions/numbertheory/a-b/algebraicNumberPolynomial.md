# algebraicNumberPolynomial

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/algebraic-number.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/algebraic-number.ts)

**Surfaces:** functions export

**Usage**

```ts
algebraicNumberPolynomial(x: AlgebraicInput): Fraction[]
algebraicNumberPolynomial(x: AlgebraicInput, variable: string): string
algebraicNumberPolynomial(x: AlgebraicInput, variable?: string): Fraction[] | string
```

**See Also:** [`algebraicIntegerQ`](algebraicIntegerQ.md) · [`algebraicNumber`](algebraicNumber.md) · [`algebraicNumberDenominator`](algebraicNumberDenominator.md) · [`algebraicNumberNorm`](algebraicNumberNorm.md) · [`algebraicNumberTrace`](algebraicNumberTrace.md) · [`algebraicUnitQ`](algebraicUnitQ.md) · [`isAlgebraicNumber`](../i-l/isAlgebraicNumber.md)
<!-- END GENERATED -->

Express an algebraic number in the power basis of its generator.

## Details

- `algebraicNumberPolynomial(x)` returns the trimmed ascending `Fraction` coefficient list `[c0, c1, ...]` of `x` in `Q(theta)`.
- When `variable` is given, it returns a formatted expression string such as `3 + 2*x`; zero is rendered as `0`.
- The input can be an `AlgebraicNumber`, number, bigint, or `Fraction`; an invalid variable type throws `TypeError`.

## Examples

### Basic Examples

```ts
algebraicNumberPolynomial(algebraicNumber([-2, 0, 1], [3, 2]), 'x'); // => "3 + 2*x"
algebraicNumberPolynomial(algebraicNumber([-2, 0, 1], [0, 0]), 'x'); // => "0"
```

### Scope

```ts
algebraicNumberPolynomial(new Fraction(5, 3), 'y'); // => "5/3"
```

## See Also

[`algebraicNumber`](algebraicNumber.md) for constructing the value and [`algebraicNumberTrace`](algebraicNumberTrace.md) and [`algebraicNumberNorm`](algebraicNumberNorm.md) for its field invariants.
