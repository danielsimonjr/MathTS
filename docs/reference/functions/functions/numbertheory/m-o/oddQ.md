# oddQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/predicates.ts)

**Surfaces:** functions export

**Usage**

```ts
oddQ(x: unknown): boolean
```

**See Also:** [`compositeQ`](../c-e/compositeQ.md) · [`coprimeQ`](../c-e/coprimeQ.md) · [`divisible`](../c-e/divisible.md) · [`divisorSum`](../c-e/divisorSum.md) · [`evenQ`](../c-e/evenQ.md) · [`factorIntegerPower`](../f-h/factorIntegerPower.md) · [`gcdExtended`](../f-h/gcdExtended.md) · [`isElementOf`](../i-l/isElementOf.md)
<!-- END GENERATED -->

Test whether a value is an odd integer.

## Details

- `oddQ(x)` is true for odd integers and false for even integers, non-integers, non-finite numbers, and non-numeric values.
- It accepts `number`, `bigint`, integer `Fraction`, and integer `BigNumber` values and never throws.

## Examples

### Basic Examples

```ts
oddQ(3); // => true
oddQ(4); // => false
```

### Scope

```ts
oddQ(-7n); // => true
oddQ(3.5); // => false
```

### Properties and Relations

```ts
oddQ(0); // => false
oddQ(NaN); // => false
```

## See Also

[`evenQ`](../c-e/evenQ.md) for the complementary test and [`divisible`](../c-e/divisible.md) for divisibility tests.
