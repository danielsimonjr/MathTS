# pid2

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/model-data/pid-controllers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/model-data/pid-controllers.ts)

**Surfaces:** functions export

**Usage**

```ts
pid2(Kp: number | LtiModelInput | PidController = 1, Ki: number | PidOptions = 0, Kd = 0, Tf = 0, b = 1, c = 1, options?: PidOptions): PidController
```

**See Also:** [`pid`](pid.md) · [`piddata`](piddata.md) · [`pidstd`](pidstd.md) · [`pidstd2`](pidstd2.md) · [`pidstddata`](pidstddata.md)
<!-- END GENERATED -->

Two-degree-of-freedom parallel PID controller.

## Details

- `u = Kp (b r - y) + Ki/s (r - y) + Kd s/(Tf s + 1) (c r - y)`, so the inputs are `[r, y]`.
- `b` weights the setpoint in the proportional term and `c` weights it in the derivative term.
- `options` sets the sample time and the integrator formulas, as for [`pid`](pid.md).
- With `b = 0.5` the proportional feedthrough is half the gain.

## Examples

### Basic Examples

```ts
pid2(1, 2, 0, 0, 0.5).toTf().numMatrix[0][0]; // => [0.5,2]
```

## See Also

[`pid`](pid.md), [`pidstd2`](pidstd2.md), [`piddata`](piddata.md).
