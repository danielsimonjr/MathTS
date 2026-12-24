# isAlgebraicNumber

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/algebraic-number.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/algebraic-number.ts)

**Surfaces:** functions export

**Usage**

```ts
isAlgebraicNumber(value: unknown): value is AlgebraicNumber
```

**See Also:** [`algebraicIntegerQ`](../a-b/algebraicIntegerQ.md) · [`algebraicNumber`](../a-b/algebraicNumber.md) · [`algebraicNumberDenominator`](../a-b/algebraicNumberDenominator.md) · [`algebraicNumberNorm`](../a-b/algebraicNumberNorm.md) · [`algebraicNumberPolynomial`](../a-b/algebraicNumberPolynomial.md) · [`algebraicNumberTrace`](../a-b/algebraicNumberTrace.md) · [`algebraicUnitQ`](../a-b/algebraicUnitQ.md)
<!-- END GENERATED -->

Test at runtime whether a value is an exact AlgebraicNumber object.

## Details

- `isAlgebraicNumber(value)` returns true only for an object with the `AlgebraicNumber` type tag, a minimal-polynomial array, and the expected internal fields.
- It is a type guard used by the algebraic-number predicates and arithmetic functions.
- Ordinary numbers, fractions, and arbitrary objects return false.

## Examples

### Basic Examples

```ts
isAlgebraicNumber(algebraicNumber([-2, 0, 1])); // => true
isAlgebraicNumber(5); // => false
```

### Scope

```ts
isAlgebraicNumber(null); // => false
```

## See Also

[`algebraicNumber`](../a-b/algebraicNumber.md) for constructing the object and [`algebraicIntegerQ`](../a-b/algebraicIntegerQ.md) for a mathematical integrality test.
