# hinfNorm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/analysis.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/analysis.ts)

**Surfaces:** functions export

**Usage**

```ts
hinfNorm(sys: LtiModelInput, tol = 1e-9): HinfNormResult
```

**See Also:** [`controllabilityMatrix`](../a-c/controllabilityMatrix.md) · [`ctrb`](../a-c/ctrb.md) · [`damp`](../d/damp.md) · [`dcgain`](../d/dcgain.md) · [`h2Norm`](h2Norm.md) · [`ltiNorm`](../l-m/ltiNorm.md) · [`observabilityMatrix`](../n-o/observabilityMatrix.md) · [`obsv`](../n-o/obsv.md)
<!-- END GENERATED -->

H-infinity peak gain and the frequency where it occurs.

## Details

- Computes the peak gain by Bruinsma–Steinbuch Hamiltonian iteration, with `tol` as the relative accuracy and a default of `1e-9`.
- Returns `{ norm, frequency }`, and `{ norm: Infinity, frequency: NaN }` for an unstable model or a pole on the stability boundary.
- The resonant peak of `1 / (s^2 + 0.2 s + 1)` is near `5.025` at about `0.99` rad/s.
- A non-proper model reports an infinite norm.

## Examples

### Basic Examples

```ts
const r = hinfNorm(tf([1], [1, 0.2, 1]));
Math.round(r.norm * 1e6) / 1e6; // => 5.025189
```

## See Also

[`h2Norm`](h2Norm.md), [`ltiNorm`](../l-m/ltiNorm.md), [`getPeakGain`](getPeakGain.md).
