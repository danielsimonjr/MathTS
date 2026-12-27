# radical

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/arithmetic-functions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/arithmetic-functions.ts)

**Surfaces:** functions export

**Usage**

```ts
radical(n: number): number
```

**See Also:** [`bigOmega`](../a-b/bigOmega.md) · [`collatzSteps`](../c-e/collatzSteps.md) · [`digitSum`](../c-e/digitSum.md) · [`digitalRoot`](../c-e/digitalRoot.md) · [`integerNthRoot`](../i-l/integerNthRoot.md) · [`isPerfect`](../i-l/isPerfect.md) · [`isPerfectPower`](../i-l/isPerfectPower.md) · [`isPrimePower`](../i-l/isPrimePower.md)
<!-- END GENERATED -->

Compute the product of the distinct prime factors of a positive integer.

## Details

- `radical(n)` is `rad(n)`, the squarefree kernel: each prime dividing `n` occurs once, whatever its exponent in `n`.
- It is multiplicative on coprime arguments and equals `n` exactly when `n` is squarefree.
- The argument must be a positive safe integer; `radical(1)` is 1.

## Examples

### Basic Examples

```ts
radical(360); // => 30
radical(12); // => 6
```

### Properties and Relations

```ts
radical(1); // => 1
radical(7); // => 7
```

## See Also

[`isSquarefree`](../i-l/isSquarefree.md), which tests whether `radical(n) === n`, [`factorInteger`](../f-h/factorInteger.md) for the full factorization, and [`smallOmega`](smallOmega.md) for the number of distinct primes.
