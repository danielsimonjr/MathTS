# digitSum

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/arithmetic-functions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/arithmetic-functions.ts)

**Surfaces:** functions export

**Usage**

```ts
digitSum(n: number, base?: number): number
digitSum(n: bigint, base?: number): bigint
digitSum(n: number | bigint, base = 10): number | bigint
```

**See Also:** [`bigOmega`](../a-b/bigOmega.md) · [`collatzSteps`](collatzSteps.md) · [`digitalRoot`](digitalRoot.md) · [`integerNthRoot`](../i-l/integerNthRoot.md) · [`isPerfect`](../i-l/isPerfect.md) · [`isPerfectPower`](../i-l/isPerfectPower.md) · [`isPrimePower`](../i-l/isPrimePower.md) · [`isSquarefree`](../i-l/isSquarefree.md)
<!-- END GENERATED -->

Sum the digits of a non-negative integer in a chosen base, exactly for bigint input.

## Details

- `digitSum(n, base)` adds the base-`base` digits of `n`; the base defaults to 10 and must be an integer at least 2.
- A `number` argument returns a `number`, while a `bigint` argument returns an exact `bigint`.
- Negative integers throw `RangeError`; `digitSum(0)` is 0 for either numeric type.

## Examples

### Basic Examples

```ts
digitSum(12345); // => 15
digitSum(255, 16); // => 30
```

### Scope

```ts
digitSum(123456789012345678901n); // => 91n
digitSum(255n, 16); // => 30n
```

### Applications

Test decimal divisibility by nine. The digit sum has the same remainder modulo nine as the original number.

```ts
digitSum(729) % 9; // => 0
```

## See Also

[`digitalRoot`](digitalRoot.md) for repeated summation, [`digitCount`](digitCount.md) for the digit count, and [`integerLength`](../i-l/integerLength.md) for the same count in another name.
