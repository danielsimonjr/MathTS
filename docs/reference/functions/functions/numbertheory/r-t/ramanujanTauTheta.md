# ramanujanTauTheta

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/ramanujan.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/ramanujan.ts)

**Surfaces:** functions export

**Usage**

```ts
ramanujanTauTheta(t: number): number
```

**See Also:** [`ramanujanTau`](ramanujanTau.md) · [`ramanujanTauL`](ramanujanTauL.md) · [`ramanujanTauZ`](ramanujanTauZ.md)
<!-- END GENERATED -->

Evaluate the phase function of the Ramanujan tau L-function.

## Details

- `ramanujanTauTheta(t)` is `Im(log Gamma(6 + i·t)) - t·ln(2π)`, used to rotate `L_tau(6 + i·t)` onto the real axis.
- It is an odd function of the real argument, with `theta(0) = 0`.
- `NaN` returns `NaN` and the infinities return the corresponding signed infinity.

## Examples

### Basic Examples

```ts
ramanujanTauTheta(0); // => 0
ramanujanTauTheta(5); // => -0.09796566631114878
```

### Properties and Relations

```ts
ramanujanTauTheta(-5) === -ramanujanTauTheta(5); // => true
```

## See Also

[`ramanujanTauZ`](ramanujanTauZ.md), which uses this phase, and [`ramanujanTauL`](ramanujanTauL.md) for the unrotated L-value.
