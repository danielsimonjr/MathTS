# pidtune

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/estimation-regulation/pid-tuning.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/estimation-regulation/pid-tuning.ts)

**Surfaces:** functions export

**Usage**

```ts
pidtune(sys: LtiModelInput, type: PidTuneType, options: PidTuneOptions = {}): PidTuneResult
```

<!-- END GENERATED -->

Tune a PID controller for a plant.

## Details

- `'phaseMargin'` (default) makes the loop gain unit at the crossover `wc`, with the target phase margin; the PID types also use `Ti = 4 Td`.
- Without `crossoverFrequency` the tuner takes the crossover that gives the largest integral gain among stable loops with gains of one sign and a gain margin of at least `2`.
- `'zieglerNichols'` applies the ultimate-gain table and `'cohenCoon'` the reaction-curve table with a first-order-plus-dead-time fit.
- The types with free setpoint weights use `c = 0` and the largest `b` that keeps the peak gain from setpoint to output within `1.05`, unless `feedforward` gives the weights.
- The gains differ from those of MATLAB, whose algorithm is not published.

## Examples

### Basic Examples

```ts
const r = pidtune(tf([1], [1, 1]), 'PI', { crossoverFrequency: 1 });
r.info.phaseMargin; // => 60
Math.round(r.controller.Kp * 1e4) / 1e4; // => 0.366
Math.round(r.controller.Ki * 1e4) / 1e4; // => 1.366
```

## See Also

[`pid`](pid.md), [`pidstd`](pidstd.md), [`margin`](../l-m/margin.md).
