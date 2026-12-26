# rejectMisusedIndexedSum

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/sum-indexed-guard.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/sum-indexed-guard.ts)

**Surfaces:** package root

**Usage**

```ts
rejectMisusedIndexedSum(args: unknown[]): void
```

<!-- END GENERATED -->

Rejects `sum(body, lo, hi, index)` written where a variadic addition was meant — the textbook `sum(i, 1, 3, i)` footgun (G21, #721).

## Details

- Fires only on exactly four arguments whose second and third are finite numbers and whose first and last are the evaluated imaginary unit value (a `Complex` with `re ≈ 0` and `im ≈ 1`). Anything else returns without error and the call proceeds as a variadic sum.
- Equal numbers (`sum(2, 1, 4, 2)`) and a scope variable named `i` are real sums and never flagged; the guard does not special-case the string `'i'`, only the evaluated imaginary unit.
- A flagged call throws `TypeError` with `sum: dummy index 'i' is the imaginary unit; use summation(expr, index, lo, hi) instead`, which names the indexed-sum entry point.

## Examples

### Basic Examples

```ts
rejectMisusedIndexedSum([2, 1, 4, 2]); // => undefined
let caughtW7 = '';
try {
  rejectMisusedIndexedSum([new Complex(0, 1), 1, 3, new Complex(0, 1)]);
} catch (errW7) {
  caughtW7 = errW7.message;
}
caughtW7; // => "sum: dummy index 'i' is the imaginary unit; use summation(expr, index, lo, hi) instead"
```

## See Also

The indexed sum itself is the [`summation`](../../../functions/cas/s-2/summation.md) entry point of the functions surface; [`quantilePlan`](quantilePlan.md) is the other statistics guard of a positional argument list.
