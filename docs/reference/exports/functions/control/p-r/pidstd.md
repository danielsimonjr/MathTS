# pidstd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/model-data/pid-controllers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/model-data/pid-controllers.ts)

**Surfaces:** functions export

**Usage**

```ts
pidstd(Kp: number | LtiModelInput | PidController = 1, Ti: number | PidOptions = Number.POSITIVE_INFINITY, Td = 0, N = Number.POSITIVE_INFINITY, options?: PidOptions): PidController
```

**See Also:** [`pid`](pid.md) · [`pid2`](pid2.md) · [`piddata`](piddata.md) · [`pidstd2`](pidstd2.md) · [`pidstddata`](pidstddata.md)
<!-- END GENERATED -->

Standard-form PID controller `C = Kp (1 + 1/(Ti s) + Td s/(Td/N s + 1))`.

## Details

- `Ti` defaults to `Infinity`, which means no integral action, and `Td` to `0`.
- `N` defaults to `Infinity`, which means no derivative filter.
- `options` sets the sample time and the integrator formulas, as for [`pid`](pid.md).
- The parallel integral gain is `Kp / Ti`, so `pidstd(2, 4)` reports `Ki = 0.5`.

## Examples

### Basic Examples

```ts
pidstd(2, 4, 0.5, 10).Ki; // => 0.5
```

## See Also

[`pid`](pid.md), [`pidstd2`](pidstd2.md), [`pidstddata`](pidstddata.md).
