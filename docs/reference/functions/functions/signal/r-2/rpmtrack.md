# rpmtrack

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/vibration/rotation-speed.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/vibration/rotation-speed.ts)

**Surfaces:** functions export

**Usage**

```ts
rpmtrack(x: SignalInput, fs: number, order: number, points: readonly (readonly [number, number])[], opts?: RpmtrackOptions): { rpm: number[]; t: number[] }
```

**See Also:** [`tachorpm`](../t/tachorpm.md)
<!-- END GENERATED -->

RPM profile through frequency points.

## Details

- `rpmtrack(x, fs, order, points, opts?)` traces the speed profile `{ rpm, t }` that follows the `order`-th harmonic through the `[time, frequency]` points, like a Viterbi path with the `penalty` on speed jumps (MATLAB `rpmtrack`).

## Examples

### Basic Examples

```ts
const t = rpmtrack([0, 1, 0, -1, 0, 1, 0, -1, 0, 1, 0, -1, 0, 1, 0, -1], 8, 1, [
  [0, 2],
  [1, 2],
]);
t.rpm.length; // => 16
```

## See Also

[`tachorpm`](../t/tachorpm.md) reads the speed from a tachometer pulse instead.
