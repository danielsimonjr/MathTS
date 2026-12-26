# ScorerHi

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/bessel/scorer-weber.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/bessel/scorer-weber.ts)

**Surfaces:** functions export

**Usage**

```ts
ScorerHi(z: number): number
ScorerHi(z: Complex): Complex
ScorerHi(z: number | Complex): number | Complex
```

**See Also:** [`ScorerGi`](ScorerGi.md) · [`ScorerGiPrime`](ScorerGiPrime.md) · [`ScorerHiPrime`](ScorerHiPrime.md) · [`WeberE`](../w/WeberE.md)
<!-- END GENERATED -->

Scorer function `Hi(z) = (1/pi) integral_0^inf exp(z t - t^3/3) dt`.

## Details

- Wolfram `ScorerHi`, DLMF section 9.12: the solution of `w'' - z w = 1/pi` that decays like `-1/(pi z)` for large negative `z`. Also `Hi(z) = Bi(z) - Gi(z)`.
- The integral is evaluated by double-exponential quadrature with the path turned by a quarter of the argument of `-w`, so both `exp(w t)` and `exp(-t^3/3)` decay along it; other sectors follow from the Airy connection formulas.

## Examples

### Basic Examples

```ts
ScorerHi(0); // => 0.4099510849640006
```

### Properties and Relations

```ts
ScorerGi(0) + ScorerHi(0); // => 0.6149266274460009
```

## See Also

[`ScorerGi`](ScorerGi.md), [`ScorerHiPrime`](ScorerHiPrime.md).
