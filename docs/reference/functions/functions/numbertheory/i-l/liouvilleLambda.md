# liouvilleLambda

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/arithmetic-functions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/arithmetic-functions.ts)

**Surfaces:** functions export

**Usage**

```ts
liouvilleLambda(n: number): -1 | 1
```

**See Also:** [`bigOmega`](../a-b/bigOmega.md) · [`collatzSteps`](../c-e/collatzSteps.md) · [`digitSum`](../c-e/digitSum.md) · [`digitalRoot`](../c-e/digitalRoot.md) · [`integerNthRoot`](integerNthRoot.md) · [`isPerfect`](isPerfect.md) · [`isPerfectPower`](isPerfectPower.md) · [`isPrimePower`](isPrimePower.md)
<!-- END GENERATED -->

Evaluate the Liouville function λ(n) = (-1)^Ω(n).

## Details

- `liouvilleLambda(n)` is `1` when `n` has an even number of prime factors counted with multiplicity and `-1` otherwise.
- It is completely multiplicative and depends on `bigOmega(n)` only modulo 2.
- The result type is the union `-1 | 1`; `liouvilleLambda(1)` is 1.

## Examples

### Basic Examples

```ts
liouvilleLambda(12); // => -1
liouvilleLambda(30); // => -1
```

### Properties and Relations

```ts
liouvilleLambda(1); // => 1
liouvilleLambda(7 * 11 * 13); // => -1
```

## See Also

[`bigOmega`](../a-b/bigOmega.md), which supplies the exponent parity, `mobiusMu` for the squarefree-restricted analogue, and [`vonMangoldt`](../v-z/vonMangoldt.md) for another arithmetic function.
