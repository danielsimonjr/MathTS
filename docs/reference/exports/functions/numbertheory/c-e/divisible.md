# divisible

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/predicates.ts)

**Surfaces:** functions export

**Usage**

```ts
divisible(n: number | bigint | Fraction, m: number | bigint | Fraction): boolean
```

**See Also:** [`compositeQ`](compositeQ.md) · [`coprimeQ`](coprimeQ.md) · [`divisorSum`](divisorSum.md) · [`evenQ`](evenQ.md) · [`factorIntegerPower`](../f-h/factorIntegerPower.md) · [`gcdExtended`](../f-h/gcdExtended.md) · [`isElementOf`](../i-l/isElementOf.md) · [`isPrimitiveRoot`](../i-l/isPrimitiveRoot.md)
<!-- END GENERATED -->

Test whether one integer or rational divides another exactly.

## Details

- `divisible(n, m)` is true when `n / m` is an integer; it accepts number, bigint, and exact `Fraction` operands.
- Fraction operands are handled exactly, so divisibility does not depend on decimal rounding.
- A zero divisor throws `RangeError`; a non-integral number operand is rejected.

## Examples

### Basic Examples

```ts
divisible(12, 4); // => true
divisible(12, 5); // => false
```

### Scope

```ts
divisible(new Fraction(3n, 2n), new Fraction(1n, 2n)); // => true
divisible(10n ** 40n, 2n ** 40n); // => true
```

## See Also

[`coprimeQ`](coprimeQ.md) for pairwise gcd tests, [`quotientRemainder`](../p-q/quotientRemainder.md) for the exact quotient and remainder, and [`gcdExtended`](../f-h/gcdExtended.md) for the gcd.
