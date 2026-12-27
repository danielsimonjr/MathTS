# Fibonorial

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/harmonic-numbers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/harmonic-numbers.ts)

**Surfaces:** functions export

**Usage**

```ts
Fibonorial(n: number): number
Fibonorial(n: bigint): bigint
Fibonorial(n: number | bigint): number | bigint
```

**See Also:** [`AlternatingFactorial`](../a-b/AlternatingFactorial.md) · [`AlternatingHarmonicNumber`](../a-b/AlternatingHarmonicNumber.md) · [`HyperHarmonicNumber`](HyperHarmonicNumber.md) · [`MultipleHarmonicNumber`](../m-o/MultipleHarmonicNumber.md)
<!-- END GENERATED -->

Multiply the first n Fibonacci numbers, exactly for bigint input.

## Details

- `Fibonorial(n)` is `F_1 · F_2 · ... · F_n`, the Fibonacci analogue of the factorial; `Fibonorial(0)` is 1.
- A `number` argument returns a number and a `bigint` argument returns an exact bigint.
- `n` must be a non-negative integer; the number result overflows for large `n` while the bigint path stays exact.

## Examples

### Basic Examples

```ts
Fibonorial(6); // => 240
Fibonorial(1); // => 1
```

### Scope

```ts
Fibonorial(10n); // => 122522400n
Fibonorial(0); // => 1
```

## See Also

[`fibonacci`](../../typed/f-1/fibonacci.md) for the individual Fibonacci numbers and [`factorial`](../../../statistics/counting/b-s/factorial.md) for the ordinary factorial.
