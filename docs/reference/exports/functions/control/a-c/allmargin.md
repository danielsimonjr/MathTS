# allmargin

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/frequency.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/frequency.ts)

**Surfaces:** functions export

**Usage**

```ts
allmargin(system: LtiModelInput | DelayStateSpaceModel): AllMarginResult
```

**See Also:** [`bode`](bode.md) · [`controlFreqs`](controlFreqs.md) · [`dbode`](../d/dbode.md) · [`dfreqresp`](../d/dfreqresp.md) · [`freqresp`](../e-h/freqresp.md) · [`margin`](../l-m/margin.md)
<!-- END GENERATED -->

Every gain, phase and delay margin of a single-input single-output open loop, with the crossover frequencies.

## Details

- The crossovers come from exact polynomial equations in `w^2`, or in `tan^2(w dt / 2)` for a discrete model, so no frequency grid biases them.
- Transport delays are exact: they leave the gain crossovers in place and lower the phase by `w * delay`.
- A continuous delay gives infinitely many phase crossovers; the list stops at the first one past the last gain crossover and the last gain extremum.
- Returns `{ gainMargin, gmFrequency, phaseMargin, pmFrequency, delayMargin, dmFrequency, stable }`, with the phase in degrees.
- For `1 / (s + 1)^3` the single gain margin is `8` at `sqrt(3)` rad/s.

## Examples

### Basic Examples

```ts
const r = allmargin(tf([1], [1, 3, 3, 1]));
r.gainMargin; // => [8]
r.gmFrequency; // => [1.7320508075688772]
r.stable; // => true
```

## See Also

[`margin`](../l-m/margin.md), [`gainMargins`](../e-h/gainMargins.md), [`phaseMargins`](../p-r/phaseMargins.md).
