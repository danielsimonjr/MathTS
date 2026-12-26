# collatzSteps

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/arithmetic-functions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/arithmetic-functions.ts)

**Surfaces:** functions export

**Usage**

```ts
collatzSteps(n: number): number
```

**See Also:** [`bigOmega`](../a-b/bigOmega.md) · [`digitSum`](digitSum.md) · [`digitalRoot`](digitalRoot.md) · [`integerNthRoot`](../i-l/integerNthRoot.md) · [`isPerfect`](../i-l/isPerfect.md) · [`isPerfectPower`](../i-l/isPerfectPower.md) · [`isPrimePower`](../i-l/isPrimePower.md) · [`isSquarefree`](../i-l/isSquarefree.md)
<!-- END GENERATED -->

Count the iterations of the Collatz (3n + 1) map needed to reach 1.

## Details

- `collatzSteps(n)` repeatedly replaces an even value by `n / 2` and an odd value by `3n + 1`, counting each replacement until 1 is reached.
- `n` must be a positive safe integer; `collatzSteps(1)` is 0 because the sequence is already at 1.
- The count is the total stopping time, not the number of odd or even steps separately.

## Examples

### Basic Examples

```ts
collatzSteps(27); // => 111
collatzSteps(1); // => 0
```

### Properties and Relations

```ts
collatzSteps(2 ** 20); // => 20
collatzSteps(6); // => 8
```

## See Also

[`digitSum`](digitSum.md) and [`digitalRoot`](digitalRoot.md) for other digit-based integer functions, and [`isPrime`](../../typed/i-1/isPrime.md) for a basic primality test.
