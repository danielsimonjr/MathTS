# coprimeQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/predicates.ts)

**Surfaces:** functions export

**Usage**

```ts
coprimeQ(...values: readonly (number | bigint)[]): boolean
```

**See Also:** [`compositeQ`](compositeQ.md) · [`divisible`](divisible.md) · [`divisorSum`](divisorSum.md) · [`evenQ`](evenQ.md) · [`factorIntegerPower`](../f-h/factorIntegerPower.md) · [`gcdExtended`](../f-h/gcdExtended.md) · [`isElementOf`](../i-l/isElementOf.md) · [`isPrimitiveRoot`](../i-l/isPrimitiveRoot.md)
<!-- END GENERATED -->

Test whether every pair of a list of integers is relatively prime.

## Details

- `coprimeQ(...values)` checks `gcd(|a|, |b|) = 1` for every pair of arguments, matching Wolfram `CoprimeQ`.
- The test is pairwise, not just on the overall gcd: `coprimeQ(6, 10, 15)` is false even though the three numbers have gcd 1.
- At least two integer arguments are required; bigint input is supported.

## Examples

### Basic Examples

```ts
coprimeQ(7, 10); // => true
coprimeQ(6, 10, 15); // => false
```

### Scope

```ts
coprimeQ(7, 10, 11); // => true
coprimeQ(0, 1); // => true
```

## See Also

[`gcdExtended`](../f-h/gcdExtended.md) for the gcd and Bézout coefficients and [`divisible`](divisible.md) for divisibility tests.
