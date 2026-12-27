# factorIntegerPower

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/predicates.ts)

**Surfaces:** functions export

**Usage**

```ts
factorIntegerPower(n: number): IntegerPowerFactor<number>
factorIntegerPower(n: bigint): IntegerPowerFactor<bigint>
factorIntegerPower(n: number | bigint): IntegerPowerFactor<number> | IntegerPowerFactor<bigint>
```

**See Also:** [`compositeQ`](../c-e/compositeQ.md) · [`coprimeQ`](../c-e/coprimeQ.md) · [`divisible`](../c-e/divisible.md) · [`divisorSum`](../c-e/divisorSum.md) · [`evenQ`](../c-e/evenQ.md) · [`gcdExtended`](gcdExtended.md) · [`isElementOf`](../i-l/isElementOf.md) · [`isPrimitiveRoot`](../i-l/isPrimitiveRoot.md)
<!-- END GENERATED -->

Write a positive integer as a base raised to a maximal exponent.

## Details

- `factorIntegerPower(n)` returns `{ base, exp }` with `base^exp = n` and `exp >= 1` as large as possible.
- Unlike `isPerfectPower`, a non-power returns `{ base: n, exp: 1 }` instead of `null`; `n = 1` gives `{ base: 1, exp: 1 }`.
- Bigint input returns a bigint base; zero, negative, and fractional inputs throw `RangeError`.

## Examples

### Basic Examples

```ts
factorIntegerPower(64); // => {"base":2,"exp":6}
factorIntegerPower(63); // => {"base":63,"exp":1}
```

### Scope

```ts
factorIntegerPower(1); // => {"base":1,"exp":1}
factorIntegerPower(3n ** 50n); // => {"base":3n,"exp":50}
```

## See Also

[`isPerfectPower`](../i-l/isPerfectPower.md) for the null-returning variant and [`factorInteger`](factorInteger.md) for the full factorization.
