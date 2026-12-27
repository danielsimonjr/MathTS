# factorInteger

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/factor-integer.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/factor-integer.ts)

**Surfaces:** functions export

**Usage**

```ts
factorInteger(n: number): Array<[number, number]>
factorInteger(n: bigint | Fraction | BigNumber): Array<[bigint, number]>
factorInteger(n: number | bigint | Fraction | BigNumber): Array<[number, number]> | Array<[bigint, number]>
```

**See Also:** [`DivisorSigma`](../c-e/DivisorSigma.md)
<!-- END GENERATED -->

Factor an integer, rational, or exact big number into prime-power pairs.

## Details

- `factorInteger(n)` returns `[prime, exponent]` pairs with ascending primes, matching Wolfram `FactorInteger`.
- For a number the primes are numbers; for `bigint`, `Fraction`, and `BigNumber` the primes are bigints, and the product `prime^exponent` reproduces `n`.
- A negative integer starts with `[-1, 1]`; a fraction gives negative exponents for denominator primes; 0, 1, and -1 give `[[0, 1]]`, `[[1, 1]]`, and `[[-1, 1]]`.
- A non-integer, a non-safe number, or an unsupported type throws.

## Examples

### Basic Examples

```ts
factorInteger(360); // => [[2, 3], [3, 2], [5, 1]]
factorInteger(-12); // => [[-1, 1], [2, 2], [3, 1]]
```

### Scope

```ts
factorInteger(360n); // => [[2n, 3], [3n, 2], [5n, 1]]
factorInteger(1); // => [[1, 1]]
```

### Properties and Relations

```ts
factorInteger(0); // => [[0, 1]]
```

## See Also

[`DivisorSigma`](../c-e/DivisorSigma.md) and [`divisorSum`](../c-e/divisorSum.md) for divisor sums, [`isSquarefree`](../i-l/isSquarefree.md) for the exponent pattern, and [`bigOmega`](../a-b/bigOmega.md) for the sum of the exponents.
