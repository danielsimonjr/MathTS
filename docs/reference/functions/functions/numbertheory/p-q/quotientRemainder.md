# quotientRemainder

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/predicates.ts)

**Surfaces:** functions export

**Usage**

```ts
quotientRemainder(m: number, n: number): [number, number]
quotientRemainder(m: bigint, n: bigint): [bigint, bigint]
quotientRemainder(m: number | bigint, n: number | bigint): [number, number] | [bigint, bigint]
```

**See Also:** [`compositeQ`](../c-e/compositeQ.md) · [`coprimeQ`](../c-e/coprimeQ.md) · [`divisible`](../c-e/divisible.md) · [`divisorSum`](../c-e/divisorSum.md) · [`evenQ`](../c-e/evenQ.md) · [`factorIntegerPower`](../f-h/factorIntegerPower.md) · [`gcdExtended`](../f-h/gcdExtended.md) · [`isElementOf`](../i-l/isElementOf.md)
<!-- END GENERATED -->

Compute the floored quotient and remainder of two integers.

## Details

- `quotientRemainder(m, n)` returns `[q, r]` with `q = floor(m/n)` and `m = q·n + r`.
- The remainder has the sign of the divisor, matching Python `divmod` and Wolfram `QuotientRemainder`.
- The operands must have the same type; a zero divisor throws `RangeError`.

## Examples

### Basic Examples

```ts
quotientRemainder(17, 5); // => [3, 2]
quotientRemainder(-17, 5); // => [-4, 3]
```

### Scope

```ts
quotientRemainder(17, -5); // => [-4, -3]
quotientRemainder(-17n, 5n); // => [-4n, 3n]
```

### Applications

Convert a signed offset from midnight into a day offset and an hour on a 24-hour clock.

```ts
quotientRemainder(-5, 24); // => [-1, 19]
```

## See Also

[`divisible`](../c-e/divisible.md) for an exact-division test, [`gcdExtended`](../f-h/gcdExtended.md) for the Euclidean algorithm, and [`integerExponent`](../i-l/integerExponent.md) for repeated division.
