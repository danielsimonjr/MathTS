# tachorpm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/vibration/rotation-speed.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/vibration/rotation-speed.ts)

**Surfaces:** functions export

**Usage**

```ts
tachorpm(x: SignalInput, fs: number, opts?: TachorpmOptions): TachorpmResult
```

**See Also:** [`rpmtrack`](../r-2/rpmtrack.md)
<!-- END GENERATED -->

RPM profile from tachometer pulses.

## Details

- `tachorpm(x, fs, opts?)` detects the pulse times of the tachometer channel across the `stateLevels` (or a two-level test), and returns `{ rpm, t, tp }` with the fitted instantaneous speed at the pulse times (MATLAB `tachorpm`).
- `pulsesPerRev` scales the pulse count to the shaft, and `fitType` with `fitPoints` shapes the polynomial fit.

## Examples

### Basic Examples

```ts
const t = tachorpm([1, 0, 1, 0, 1, 0, 1, 0], 8);
t.rpm.length; // => 8
```

## See Also

[`rpmtrack`](../r-2/rpmtrack.md) tracks the speed of the vibration instead of the pulses.
