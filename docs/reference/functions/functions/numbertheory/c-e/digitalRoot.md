# digitalRoot

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/arithmetic-functions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/arithmetic-functions.ts)

**Surfaces:** functions export

**Usage**

```ts
digitalRoot(n: number): number
```

**See Also:** [`bigOmega`](../a-b/bigOmega.md) · [`collatzSteps`](collatzSteps.md) · [`digitSum`](digitSum.md) · [`integerNthRoot`](../i-l/integerNthRoot.md) · [`isPerfect`](../i-l/isPerfect.md) · [`isPerfectPower`](../i-l/isPerfectPower.md) · [`isPrimePower`](../i-l/isPrimePower.md) · [`isSquarefree`](../i-l/isSquarefree.md)
<!-- END GENERATED -->

Compute the repeated base-10 digit sum of a non-negative integer until one digit remains.

## Details

- `digitalRoot(n)` is `n` itself for 0, and `1 + ((n - 1) mod 9)` otherwise, the closed form of repeated digit summation.
- The argument must be a non-negative safe integer; negative or fractional values throw `RangeError`.
- The result is always an integer from 0 to 9 and is congruent to `n` modulo 9.

## Examples

### Basic Examples

```ts
digitalRoot(12345); // => 6
digitalRoot(0); // => 0
```

### Properties and Relations

```ts
digitalRoot(999); // => 9
digitalRoot(123456789) === digitalRoot(45); // => true
```

## See Also

[`digitSum`](digitSum.md) for one pass of digit summation, [`digitCount`](digitCount.md) for the number of digits, and [`numberDigit`](../m-o/numberDigit.md) for a selected digit.
