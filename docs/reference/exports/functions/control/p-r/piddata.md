# piddata

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/model-data/pid-controllers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/model-data/pid-controllers.ts)

**Surfaces:** functions export

**Usage**

```ts
piddata(sys: PidController | LtiModelInput): PidData
```

**See Also:** [`pid`](pid.md) · [`pid2`](pid2.md) · [`pidstd`](pidstd.md) · [`pidstd2`](pidstd2.md) · [`pidstddata`](pidstddata.md)
<!-- END GENERATED -->

Parallel-form parameters of a PID controller.

## Details

- Returns `{ Kp, Ki, Kd, Tf, Ts }`, plus `b` and `c` for a two-degree-of-freedom controller.
- Accepts a controller object, or a transfer function that is a PID controller.
- A standard-form controller converts, so `pidstd(2, 4)` reports `Ki = 0.5`.
- A transfer function that is not a PID controller throws.

## Examples

### Basic Examples

```ts
piddata(pidstd(2, 4)).Ki; // => 0.5
```

## See Also

[`pid`](pid.md), [`pidstddata`](pidstddata.md), [`pidstd`](pidstd.md).
