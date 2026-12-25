# systemBandwidth

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/frequency-analysis/response-curves.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/frequency-analysis/response-curves.ts)

**Surfaces:** functions export

**Usage**

```ts
systemBandwidth(sys: LtiModelInput, dbdrop = -3): number
```

**See Also:** [`nichols`](../n-o/nichols.md) · [`nyquist`](../n-o/nyquist.md) · [`sigma`](sigma.md)
<!-- END GENERATED -->

Bandwidth of a single-input single-output model.

## Details

- The bandwidth is the first frequency where the gain falls below `10^(dbdrop / 20)` times the DC gain.
- `dbdrop` is negative and defaults to `-3`, the half-power point.
- The crossing comes from polynomial roots, not a frequency grid.
- A model that is not single-input single-output throws `RangeError`; a zero or infinite DC gain gives `NaN`.
- `bandwidth(matrix)` in the matrix package is the matrix bandwidth, hence the different name.

## Examples

### Basic Examples

```ts
Math.round(systemBandwidth(tf([1], [1, 1])) * 1e4) / 1e4; // => 0.9976
```

## See Also

[`bode`](../a-c/bode.md), [`dcgain`](../d/dcgain.md), [`getPeakGain`](../e-h/getPeakGain.md).
