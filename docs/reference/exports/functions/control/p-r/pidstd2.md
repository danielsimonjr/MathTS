# pidstd2

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/model-data/pid-controllers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/model-data/pid-controllers.ts)

**Surfaces:** functions export

**Usage**

```ts
pidstd2(Kp: number | LtiModelInput | PidController = 1, Ti: number | PidOptions = Number.POSITIVE_INFINITY, Td = 0, N = Number.POSITIVE_INFINITY, b = 1, c = 1, options?: PidOptions): PidController
```

**See Also:** [`pid`](pid.md) · [`pid2`](pid2.md) · [`piddata`](piddata.md) · [`pidstd`](pidstd.md) · [`pidstddata`](pidstddata.md)
<!-- END GENERATED -->

Two-degree-of-freedom standard-form PID controller.

## Details

- `u = Kp ((b r - y) + (r - y)/(Ti s) + Td s/(Td/N s + 1) (c r - y))`, so the inputs are `[r, y]`.
- The defaults are `Ti = Infinity`, `Td = 0` and `N = Infinity`.
- `b` weights the setpoint in the proportional term and `c` in the derivative term.
- A value that does not describe a standard-form controller makes [`pidstddata`](pidstddata.md) throw.

## Examples

### Basic Examples

```ts
pidstd2(2, 4, 0, Infinity, 0.5, 0).b; // => 0.5
```

## See Also

[`pidstd`](pidstd.md), [`pid2`](pid2.md), [`pidstddata`](pidstddata.md).
