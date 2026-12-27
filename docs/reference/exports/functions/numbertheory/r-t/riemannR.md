# riemannR

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/sequences.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/sequences.ts)

**Surfaces:** functions export

**Usage**

```ts
riemannR(x: number): number
```

**See Also:** [`cellularAutomaton`](../c-e/cellularAutomaton.md) · [`mersennePrimeExponent`](../m-o/mersennePrimeExponent.md) · [`mersennePrimeExponentQ`](../m-o/mersennePrimeExponentQ.md) · [`partitionsQ`](../p-q/partitionsQ.md) · [`perfectNumber`](../p-q/perfectNumber.md) · [`polygonalNumber`](../p-q/polygonalNumber.md) · [`rudinShapiro`](rudinShapiro.md) · [`shiftRegisterSequence`](shiftRegisterSequence.md)
<!-- END GENERATED -->

Evaluate the Riemann prime-counting function R(x).

## Details

- `riemannR(x)` is `1 + Σ (ln x)^k / (k · k! · zeta(k+1))`, the Gram series for Riemann's R function.
- It matches Wolfram `RiemannR` and mpmath `riemannr` to double precision for non-negative `x`.
- `riemannR(0)` is 0, `riemannR(1)` is 1, and `x < 0` or `NaN` gives `NaN`; `Infinity` gives `Infinity`.

## Examples

### Basic Examples

```ts
riemannR(100); // => 25.661633266924188
riemannR(1); // => 1
```

### Scope

```ts
riemannR(1000); // => 168.35944628116727
riemannR(0); // => 0
```

### Properties and Relations

```ts
riemannR(Infinity); // => Infinity
```

## See Also

[`primes`](../p-q/primes.md) for exact prime counting on finite ranges and [`mertens`](../m-o/mertens.md) for another Möbius-weighted function.
