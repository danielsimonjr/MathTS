# ScorerGi

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/bessel/scorer-weber.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/bessel/scorer-weber.ts)

**Surfaces:** functions export

**Usage**

```ts
ScorerGi(z: number): number
ScorerGi(z: Complex): Complex
ScorerGi(z: number | Complex): number | Complex
```

**See Also:** [`ScorerGiPrime`](ScorerGiPrime.md) · [`ScorerHi`](ScorerHi.md) · [`ScorerHiPrime`](ScorerHiPrime.md) · [`WeberE`](../w/WeberE.md)
<!-- END GENERATED -->

Scorer function `Gi(z)`, the decaying solution of `w'' - z w = -1/pi`.

## Details

- `Gi(z) + Hi(z) = Bi(z)` for every `z`; Wolfram `ScorerGi`, DLMF section 9.12. It decays like `1 / (pi z)` for large positive `z`.
- The plane splits into sectors: `Hi` comes from double-exponential quadrature of its integral only where the exponent decays without cancellation, and the connection formulas with the Airy functions carry the rest, each in the sector where its terms do not cancel.
- A real argument gives a `number`, a `Complex` argument a `Complex`.

## Examples

### Basic Examples

```ts
ScorerGi(0); // => 0.2049755424820003
ScorerGi(1); // => 0.235218439810438
```

### Properties and Relations

```ts
ScorerGi(0) + ScorerHi(0); // => 0.6149266274460009
```

## See Also

[`ScorerHi`](ScorerHi.md), [`ScorerGiPrime`](ScorerGiPrime.md).
