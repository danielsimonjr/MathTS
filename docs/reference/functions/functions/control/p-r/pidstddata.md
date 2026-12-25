# pidstddata

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/model-data/pid-controllers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/model-data/pid-controllers.ts)

**Surfaces:** functions export

**Usage**

```ts
pidstddata(sys: PidController | LtiModelInput): PidStdData
```

**See Also:** [`pid`](pid.md) · [`pid2`](pid2.md) · [`piddata`](piddata.md) · [`pidstd`](pidstd.md) · [`pidstd2`](pidstd2.md)
<!-- END GENERATED -->

Standard-form parameters of a PID controller.

## Details

- Returns `{ Kp, Ti, Td, N, Ts }`, plus `b` and `c` for a two-degree-of-freedom controller.
- The parallel parameters convert, so `pid(2, 0.5, 1, 0.1)` reports `Ti = 4`, `Td = 0.5` and `N = 5`.
- A controller that has no standard form throws.
- [`piddata`](piddata.md) reports the parallel form instead.

## Examples

### Basic Examples

```ts
pidstddata(pid(2, 0.5, 1, 0.1)); // => {"Kp":2,"Ti":4,"Td":0.5,"N":5,"Ts":0}
```

## See Also

[`piddata`](piddata.md), [`pidstd`](pidstd.md), [`pidstd2`](pidstd2.md).
