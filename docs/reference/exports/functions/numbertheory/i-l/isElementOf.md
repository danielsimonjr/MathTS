# isElementOf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/predicates.ts)

**Surfaces:** functions export

**Usage**

```ts
isElementOf(x: unknown, domain: NumberDomainDescriptor | NumberDomainName): boolean
```

**See Also:** [`compositeQ`](../c-e/compositeQ.md) · [`coprimeQ`](../c-e/coprimeQ.md) · [`divisible`](../c-e/divisible.md) · [`divisorSum`](../c-e/divisorSum.md) · [`evenQ`](../c-e/evenQ.md) · [`factorIntegerPower`](../f-h/factorIntegerPower.md) · [`gcdExtended`](../f-h/gcdExtended.md) · [`isPrimitiveRoot`](isPrimitiveRoot.md)
<!-- END GENERATED -->

Test membership of a value in a named mathematical domain.

## Details

- `isElementOf(x, domain)` accepts a domain descriptor such as `Rationals` or a string such as `Integers`, `Reals`, `Complexes`, `Primes`, or `Algebraics`.
- Signed variants including `PositiveIntegers`, `NonNegativeReals`, and `NegativeIntegers` are supported.
- An unrecognized domain name or descriptor throws `TypeError`.

## Examples

### Basic Examples

```ts
isElementOf(42, 'Integers'); // => true
isElementOf(7, 'Primes'); // => true
```

### Scope

```ts
isElementOf(new Fraction(2, 3), 'Rationals'); // => true
isElementOf(new Complex(1, 2), 'Reals'); // => false
```

### Properties and Relations

```ts
isElementOf(new Complex(3, 0), 'Reals'); // => true
```

## See Also

[`oddQ`](../m-o/oddQ.md) and [`evenQ`](../c-e/evenQ.md) for parity predicates, [`isPrime`](../../typed/i-1/isPrime.md) for primality, and [`algebraicIntegerQ`](../a-b/algebraicIntegerQ.md) for algebraic integers.
