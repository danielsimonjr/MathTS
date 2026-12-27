# ramanujanTauZ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/ramanujan.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/ramanujan.ts)

**Surfaces:** functions export

**Usage**

```ts
ramanujanTauZ(t: number): number
```

**See Also:** [`ramanujanTau`](ramanujanTau.md) · [`ramanujanTauL`](ramanujanTauL.md) · [`ramanujanTauTheta`](ramanujanTauTheta.md)
<!-- END GENERATED -->

Evaluate the real-valued Hardy Z-function of the Ramanujan tau L-function.

## Details

- `ramanujanTauZ(t)` returns `exp(i·theta_tau(t)) · L_tau(6 + i·t)` as a real number.
- It is an even function; its zeros on the real line are the critical-line zeros of the tau L-function.
- `NaN` or an infinite argument returns `NaN`.

## Examples

### Basic Examples

```ts
ramanujanTauZ(0); // => 0.7921228386460293
ramanujanTauZ(5); // => 1.3732343891477488
```

### Properties and Relations

```ts
ramanujanTauZ(-5) === ramanujanTauZ(5); // => true
```

## See Also

[`ramanujanTauTheta`](ramanujanTauTheta.md) for the phase, [`ramanujanTauL`](ramanujanTauL.md) for the L-function, and [`ramanujanTau`](ramanujanTau.md) for the coefficients.
