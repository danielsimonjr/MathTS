# pid

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/model-data/pid-controllers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/model-data/pid-controllers.ts)

**Surfaces:** functions export

**Usage**

```ts
pid(Kp: number | LtiModelInput | PidController = 1, Ki: number | PidOptions = 0, Kd = 0, Tf = 0, options?: PidOptions): PidController
```

**See Also:** [`pid2`](pid2.md) · [`piddata`](piddata.md) · [`pidstd`](pidstd.md) · [`pidstd2`](pidstd2.md) · [`pidstddata`](pidstddata.md)
<!-- END GENERATED -->

Parallel-form PID controller `C = Kp + Ki/s + Kd s/(Tf s + 1)`.

## Details

- In discrete time `Ki/s` becomes `Ki IF(z)` and the derivative becomes `Kd / (Tf + DF(z))`.
- `options` sets the sample time and the integrator formula: `'ForwardEuler'`, `'BackwardEuler'` or `'Trapezoidal'`.
- `pid(sys)` recovers the parameters from a transfer function or converts a standard-form controller.
- `.toTf()` returns the transfer function, whose numerator and denominator follow from the four gains.

## Examples

### Basic Examples

```ts
const c = pid(1, 2, 3, 0.5);
c.toTf().num; // => [7,4,4]
c.toTf().den; // => [1,2,0]
```

## See Also

[`pid2`](pid2.md), [`pidstd`](pidstd.md), [`piddata`](piddata.md), [`pidtune`](../p-r/pidtune.md).
