# ScorerGiPrime

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/bessel/scorer-weber.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/bessel/scorer-weber.ts)

**Surfaces:** functions export

**Usage**

```ts
ScorerGiPrime(z: number): number
ScorerGiPrime(z: Complex): Complex
ScorerGiPrime(z: number | Complex): number | Complex
```

**See Also:** [`ScorerGi`](ScorerGi.md) · [`ScorerHi`](ScorerHi.md) · [`ScorerHiPrime`](ScorerHiPrime.md) · [`WeberE`](../w/WeberE.md)
<!-- END GENERATED -->

Derivative `Gi'(z)` of the Scorer function.

## Details

- Wolfram `ScorerGiPrime`; the derivative of the decaying solution of `w'' - z w = -1/pi`.
- For a real argument running to `-Infinity` the value oscillates with a growing amplitude and the limit does not exist: large negative real `z` gives `NaN` for the derivative itself (the other three of the family settle to `0` or `Infinity`).
- A real argument gives a `number`, a `Complex` argument a `Complex`.

## Examples

### Basic Examples

```ts
ScorerGiPrime(0); // => 0.14942945245127554
```

## See Also

[`ScorerGi`](ScorerGi.md), [`ScorerHiPrime`](ScorerHiPrime.md).
