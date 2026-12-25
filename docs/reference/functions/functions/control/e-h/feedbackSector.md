# feedbackSector

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/frequency-analysis/stability-margins.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/frequency-analysis/stability-margins.ts)

**Surfaces:** functions export

**Usage**

```ts
feedbackSector(sys: LtiModelInput, sector: SectorBounds): FeedbackSectorResult
```

**See Also:** [`gainMargins`](gainMargins.md) · [`gainPhaseMargins`](gainPhaseMargins.md) · [`nicholsGridLines`](../n-o/nicholsGridLines.md) · [`nyquistGridLines`](../n-o/nyquistGridLines.md) · [`phaseMargins`](../p-r/phaseMargins.md) · [`stabilityMargins`](../s-1/stabilityMargins.md)
<!-- END GENERATED -->

Critical region and circle criterion for a loop with a sector-bounded nonlinearity.

## Details

- The loop is `u = -phi(y)` with `k1 <= phi(y)/y <= k2`, given as `sector = [k1, k2]` where `k2` may be `Infinity`.
- For `0 < k1 < k2` the Nyquist curve must stay out of the disk through `-1/k1` and `-1/k2`; for `k1 = 0` it must stay right of `-1/k2`; for `k1 < 0 < k2` it must stay inside the disk.
- Returns `{ region, stable }`, where `stable` is the circle criterion's verdict, which is sufficient and not necessary.
- The model must be single-input single-output, and `k1` must be below `k2`.

## Examples

### Basic Examples

```ts
const r = feedbackSector(tf([1], [1, 1]), [1, 3]);
r.stable; // => true
r.region.center; // => -0.6666666666666666
```

## See Also

[`stabilityMargins`](../s-1/stabilityMargins.md), [`isPassive`](../i-k/isPassive.md), [`nyquist`](../n-o/nyquist.md).
