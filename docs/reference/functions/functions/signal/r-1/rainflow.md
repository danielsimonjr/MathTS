# rainflow

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/vibration/cycle-counting.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/vibration/cycle-counting.ts)

**Surfaces:** functions export

**Usage**

```ts
rainflow(x: SignalInput, opts?: RainflowOptions): RainflowCycle[]
```

<!-- END GENERATED -->

Rainflow cycle counting.

## Details

- `rainflow(x)` returns the rows `[count, range, mean, start, end]` of the cycles that the ASTM E 1049 algorithm closes, full cycles in the order they close, with the residue's half cycles last (MATLAB `rainflow`).

## Examples

### Basic Examples

```ts
const r = rainflow([-2, 1, -3, 5, -1, 3, -4, 4, -2]);
r[0].range; // => 3
```

## See Also

[`srs`](../s-2/srs.md) is the other load-history measure of vibration fatigue.
