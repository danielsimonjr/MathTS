# vonMangoldt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/arithmetic-functions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/arithmetic-functions.ts)

**Surfaces:** functions export

**Usage**

```ts
vonMangoldt(n: number): number
```

**See Also:** [`bigOmega`](../a-b/bigOmega.md) · [`collatzSteps`](../c-e/collatzSteps.md) · [`digitSum`](../c-e/digitSum.md) · [`digitalRoot`](../c-e/digitalRoot.md) · [`integerNthRoot`](../i-l/integerNthRoot.md) · [`isPerfect`](../i-l/isPerfect.md) · [`isPerfectPower`](../i-l/isPerfectPower.md) · [`isPrimePower`](../i-l/isPrimePower.md)
<!-- END GENERATED -->

Evaluate the von Mangoldt function Λ(n), which is ln p exactly on prime powers.

## Details

- `vonMangoldt(n)` returns `ln(p)` when `n = p^k` for a prime `p` and `k >= 1`, and 0 otherwise.
- The argument must be a positive safe integer; 1 is not a prime power and gives 0.
- The values are natural logarithms of the base prime, independent of the exponent `k`.

## Examples

### Basic Examples

```ts
vonMangoldt(8); // => 0.6931471805599453
vonMangoldt(6); // => 0
```

### Properties and Relations

```ts
vonMangoldt(1); // => 0
vonMangoldt(9) === Math.log(3); // => true
```

## See Also

[`isPrimePower`](../i-l/isPrimePower.md) for the underlying prime-power test, [`bigOmega`](../a-b/bigOmega.md) for the total number of prime factors, and `chebyshevPsi`, when present, for the summatory function.
