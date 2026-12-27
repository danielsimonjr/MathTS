# gensig

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/model-data/accessors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/model-data/accessors.ts)

**Surfaces:** functions export

**Usage**

```ts
gensig(type: SignalType, tau: number, tf: number = 5 * tau, ts: number = tau / 64): GeneratedSignal
```

**See Also:** [`db2mag`](../d/db2mag.md) · [`filt`](filt.md) · [`isStableSystem`](../i-k/isStableSystem.md) · [`isproper`](../i-k/isproper.md) · [`mag2db`](../l-m/mag2db.md) · [`ssdata`](../s-1/ssdata.md) · [`tfdata`](../t-z/tfdata.md) · [`zpkdata`](../t-z/zpkdata.md)
<!-- END GENERATED -->

Periodic test signal for a time simulation.

## Details

- `'sin'` and `'sine'` give `sin(2 pi t / tau)`, and `'cos'` and `'cosine'` its cosine.
- `'square'` is `1` in the second half of each period and `0` in the first, and `'pulse'` is `1` for one sample at the start of each period.
- `tf` defaults to `5 tau` and `ts` to `tau / 64`.
- Returns `{ u, t }`, the signal and its time vector.

## Examples

### Basic Examples

```ts
gensig('square', 2, 3, 1).u; // => [0,1,0,1]
gensig('square', 2, 3, 1).t; // => [0,1,2,3]
```

## See Also

[`lsim`](../l-m/lsim.md), [`step`](../s-1/step.md), [`impulse`](../i-k/impulse.md).
