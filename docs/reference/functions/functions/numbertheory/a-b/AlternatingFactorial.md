# AlternatingFactorial

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/harmonic-numbers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/harmonic-numbers.ts)

**Surfaces:** functions export

**Usage**

```ts
AlternatingFactorial(n: number): number
AlternatingFactorial(n: bigint): bigint
AlternatingFactorial(n: number | bigint): number | bigint
```

**See Also:** [`AlternatingHarmonicNumber`](AlternatingHarmonicNumber.md) · [`Fibonorial`](../f-h/Fibonorial.md) · [`HyperHarmonicNumber`](../f-h/HyperHarmonicNumber.md) · [`MultipleHarmonicNumber`](../m-o/MultipleHarmonicNumber.md)
<!-- END GENERATED -->

Evaluate the alternating factorial n! - (n-1)! + ... ± 1!.

## Details

- `AlternatingFactorial(n)` is the alternating sum `n! - (n-1)! + (n-2)! - ... + (-1)^(n-1) · 1!`.
- A `number` argument gives a number and a `bigint` argument gives an exact bigint; `n` must be a non-negative integer.
- The number result overflows to `Infinity` for large `n`; the bigint path keeps growing exactly.

## Examples

### Basic Examples

```ts
AlternatingFactorial(5); // => 101
AlternatingFactorial(6); // => 619
```

### Scope

```ts
AlternatingFactorial(10n); // => 3301819n
AlternatingFactorial(0); // => 0
```

## See Also

[`factorial`](../../../statistics/counting/b-s/factorial.md) for the ordinary factorial and [`Fibonorial`](../f-h/Fibonorial.md) for a Fibonacci analogue.
