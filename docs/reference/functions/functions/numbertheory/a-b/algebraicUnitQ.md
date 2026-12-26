# algebraicUnitQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/algebraic-number.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/algebraic-number.ts)

**Surfaces:** functions export

**Usage**

```ts
algebraicUnitQ(x: unknown): boolean
```

**See Also:** [`algebraicIntegerQ`](algebraicIntegerQ.md) · [`algebraicNumber`](algebraicNumber.md) · [`algebraicNumberDenominator`](algebraicNumberDenominator.md) · [`algebraicNumberNorm`](algebraicNumberNorm.md) · [`algebraicNumberPolynomial`](algebraicNumberPolynomial.md) · [`algebraicNumberTrace`](algebraicNumberTrace.md) · [`isAlgebraicNumber`](../i-l/isAlgebraicNumber.md)
<!-- END GENERATED -->

Test whether a value is an algebraic unit.

## Details

- `algebraicUnitQ(x)` is true when `x` is an algebraic integer and its reciprocal is also an algebraic integer, equivalently when its field norm is `±1`.
- For numbers, bigints, and fractions only `1` and `-1` qualify; for Gaussian integers the norm `re^2 + im^2` must be 1.
- For an `AlgebraicNumber` the monic minimal polynomial must have integer coefficients and constant term `±1`.

## Examples

### Basic Examples

```ts
algebraicUnitQ(algebraicNumber([-1, -1, 1])); // => true
algebraicUnitQ(algebraicNumber([-2, 0, 1])); // => false
```

### Scope

```ts
algebraicUnitQ(-1); // => true
algebraicUnitQ(2); // => false
```

### Properties and Relations

```ts
algebraicUnitQ(algebraicNumber([-2, 0, 1], [1, 1])); // => true
```

## See Also

[`algebraicIntegerQ`](algebraicIntegerQ.md) for integrality, [`algebraicNumberNorm`](algebraicNumberNorm.md) for the norm that decides the unit property, and [`rootOfUnityQ`](../r-t/rootOfUnityQ.md) for roots of unity.
