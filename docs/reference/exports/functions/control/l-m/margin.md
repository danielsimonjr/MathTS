# margin

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/frequency.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/frequency.ts)

**Surfaces:** functions export

**Usage**

```ts
margin(system: LtiModelInput | DelayStateSpaceModel): MarginResult
```

**See Also:** [`allmargin`](../a-c/allmargin.md) · [`bode`](../a-c/bode.md) · [`controlFreqs`](../a-c/controlFreqs.md) · [`dbode`](../d/dbode.md) · [`dfreqresp`](../d/dfreqresp.md) · [`freqresp`](../e-h/freqresp.md)
<!-- END GENERATED -->

Minimum gain and phase margins of a single-input single-output open loop.

## Details

- Returns `{ gm, gmDb, pm, wcg, wcp, stable }`, with the gain margin in absolute value and in decibels.
- Without a phase crossover the gain margin is `Infinity`, its decibel value is `Infinity` and `wcg` is `NaN`; without a gain crossover the phase margin is `Infinity` and `wcp` is `NaN`.
- Transport delays are exact, as in [`allmargin`](../a-c/allmargin.md).
- For `1 / (s + 1)^3` the gain margin is `8`, about `18.0618` dB, at `sqrt(3)` rad/s.

## Examples

### Basic Examples

```ts
const r = margin(tf([1], [1, 3, 3, 1]));
r.gm; // => 8
Math.round(r.gmDb * 1e6) / 1e6; // => 18.0618
Math.round(r.wcg * 1e6) / 1e6; // => 1.732051
```

## See Also

[`allmargin`](../a-c/allmargin.md), [`gainMargins`](../e-h/gainMargins.md), [`phaseMargins`](../p-r/phaseMargins.md), [`stabilityMargins`](../s-1/stabilityMargins.md).
