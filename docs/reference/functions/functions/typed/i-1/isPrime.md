# isPrime

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/exact/counting.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/exact/counting.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
isPrime(args_0: Fraction): boolean
isPrime(...args: unknown[]): unknown
```

**See Also:** [`bellNumbers`](../b-1/bellNumbers.md) · [`catalan`](../c-1/catalan.md) · [`composition`](../c-3/composition.md) · [`invmod`](invmod.md) · [`stirlingS2`](../s-2/stirlingS2.md)
<!-- END GENERATED -->

Primality test for integers (trial division, sufficient over the safe-integer range).

## Details

- `n` — Integer; `n < 2` is not prime.
- Exact arguments keep exact result types.

## Examples

### Basic Examples

```ts
isPrime(97); // => true
isPrime(96); // => false
```

## See Also

[`primeFactors`](../p-3/primeFactors.md) splits a composite.
