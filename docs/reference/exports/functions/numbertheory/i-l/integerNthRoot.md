# integerNthRoot

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/arithmetic-functions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/arithmetic-functions.ts)

**Surfaces:** functions export

**Usage**

```ts
integerNthRoot(n: bigint, k: number): bigint
```

**See Also:** [`bigOmega`](../a-b/bigOmega.md) · [`collatzSteps`](../c-e/collatzSteps.md) · [`digitSum`](../c-e/digitSum.md) · [`digitalRoot`](../c-e/digitalRoot.md) · [`isPerfect`](isPerfect.md) · [`isPerfectPower`](isPerfectPower.md) · [`isPrimePower`](isPrimePower.md) · [`isSquarefree`](isSquarefree.md)
<!-- END GENERATED -->

Compute the floor of the k-th root of a non-negative bigint by exact binary search.

## Details

- `integerNthRoot(n, k)` returns the largest bigint `r` with `r^k <= n`.
- `n` must be non-negative and `k` must be a positive safe integer; `k = 1` returns `n` itself.
- The search works on bigints, so inputs beyond the safe-number range stay exact.

## Examples

### Basic Examples

```ts
integerNthRoot(1001n, 3); // => 10n
integerNthRoot(10n ** 30n, 3); // => 10000000000n
```

### Properties and Relations

```ts
integerNthRoot(15n, 2); // => 3n
integerNthRoot(7n, 1); // => 7n
```

## See Also

[`isPerfectPower`](isPerfectPower.md) and [`isPrimePower`](isPrimePower.md), which use exact root tests, and [`integerExponent`](integerExponent.md) for the exponent of a prime power.
