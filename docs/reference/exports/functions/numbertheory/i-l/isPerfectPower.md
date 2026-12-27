# isPerfectPower

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/arithmetic-functions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/arithmetic-functions.ts)

**Surfaces:** functions export

**Usage**

```ts
isPerfectPower(n: number): { base: number; exp: number } | null
```

**See Also:** [`bigOmega`](../a-b/bigOmega.md) · [`collatzSteps`](../c-e/collatzSteps.md) · [`digitSum`](../c-e/digitSum.md) · [`digitalRoot`](../c-e/digitalRoot.md) · [`integerNthRoot`](integerNthRoot.md) · [`isPerfect`](isPerfect.md) · [`isPrimePower`](isPrimePower.md) · [`isSquarefree`](isSquarefree.md)
<!-- END GENERATED -->

Find the integer base and the largest exponent that write a number as a perfect power.

## Details

- `isPerfectPower(n)` returns `{ base, exp }` with `n = base^exp`, `base > 1`, and the largest possible exponent; otherwise it returns `null`.
- The exponent is searched downward from `floor(log2(n))`, and the root is verified with exact bigint arithmetic.
- Values below 2 and non-safe integers return `null`.

## Examples

### Basic Examples

```ts
isPerfectPower(64); // => {"base":2,"exp":6}
isPerfectPower(12); // => null
```

### Properties and Relations

```ts
isPerfectPower(81); // => {"base":3,"exp":4}
isPerfectPower(1); // => null
```

## See Also

[`isPrimePower`](isPrimePower.md) for the prime-base case, [`integerNthRoot`](integerNthRoot.md) for exact roots, and [`factorInteger`](../f-h/factorInteger.md) for the factorization.
