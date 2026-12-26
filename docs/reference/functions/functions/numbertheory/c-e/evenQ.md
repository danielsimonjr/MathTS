# evenQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/predicates.ts)

**Surfaces:** functions export

**Usage**

```ts
evenQ(x: unknown): boolean
```

**See Also:** [`compositeQ`](compositeQ.md) · [`coprimeQ`](coprimeQ.md) · [`divisible`](divisible.md) · [`divisorSum`](divisorSum.md) · [`factorIntegerPower`](../f-h/factorIntegerPower.md) · [`gcdExtended`](../f-h/gcdExtended.md) · [`isElementOf`](../i-l/isElementOf.md) · [`isPrimitiveRoot`](../i-l/isPrimitiveRoot.md)
<!-- END GENERATED -->

Test whether a value is an even integer.

## Details

- `evenQ(x)` is true for even integers and false for odd integers, non-integers, non-finite numbers, and non-numeric values.
- It accepts `number`, `bigint`, integer `Fraction`, and integer `BigNumber` values and never throws.

## Examples

### Basic Examples

```ts
evenQ(4); // => true
evenQ(3); // => false
```

### Scope

```ts
evenQ(-2n); // => true
evenQ(2.5); // => false
```

### Properties and Relations

```ts
evenQ(0); // => true
evenQ(NaN); // => false
```

## See Also

[`oddQ`](../m-o/oddQ.md) for the complementary test and [`divisible`](divisible.md) for divisibility by any integer.
