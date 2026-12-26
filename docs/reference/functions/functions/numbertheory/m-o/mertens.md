# mertens

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/arithmetic-functions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/arithmetic-functions.ts)

**Surfaces:** functions export

**Usage**

```ts
mertens(n: number): number
```

**See Also:** [`bigOmega`](../a-b/bigOmega.md) · [`collatzSteps`](../c-e/collatzSteps.md) · [`digitSum`](../c-e/digitSum.md) · [`digitalRoot`](../c-e/digitalRoot.md) · [`integerNthRoot`](../i-l/integerNthRoot.md) · [`isPerfect`](../i-l/isPerfect.md) · [`isPerfectPower`](../i-l/isPerfectPower.md) · [`isPrimePower`](../i-l/isPrimePower.md)
<!-- END GENERATED -->

Evaluate the Mertens function M(n), the summatory function of the Möbius function.

## Details

- `mertens(n)` returns `Σ μ(k)` for `k = 1, ..., n`, computed with a linear sieve over `μ` values.
- The argument must be a positive safe integer; an allocation guard rejects `n` above 100,000,000.
- The function can be negative, zero, or positive; `mertens(10)` is -1.

## Examples

### Basic Examples

```ts
mertens(10); // => -1
mertens(1); // => 1
```

### Properties and Relations

```ts
mertens(100); // => 1
```

## See Also

`mobiusMu` for the term being summed and [`liouvilleLambda`](../i-l/liouvilleLambda.md) for the related parity function.
