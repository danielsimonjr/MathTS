# statelevels

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/measurements/state-levels.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/measurements/state-levels.ts)

**Surfaces:** functions export

**Usage**

```ts
statelevels(x: SignalInput, opts?: StateLevelOptions): StateLevelResult
```

<!-- END GENERATED -->

State levels of a two-level waveform.

## Details

- `statelevels(x, nbins?, method?, opts?)` splits the histogram of the samples around its median bin and returns `{ levels, histogram, binLevels }`: the mode (or mean) density of each half, over `nbins` bins of the IEEE Std 181 analysis (MATLAB `statelevels`).

## Examples

### Basic Examples

```ts
const s = statelevels([0, 0, 1, 1, 0, 0, 1, 1]);
s.levels[0].toFixed(3); // => '0.005'
```

## See Also

[`midcross`](../m-1/midcross.md) finds the mid level between these states.
