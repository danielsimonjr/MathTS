# modalfrf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/vibration/modal-frequency-response.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/vibration/modal-frequency-response.ts)

**Surfaces:** functions export

**Usage**

```ts
modalfrf(x: SignalChannels, y: SignalChannels, fs: number, window: number | SignalInput, opts?: ModalfrfOptions): ModalfrfResult
```

<!-- END GENERATED -->

Frequency-response functions for modal analysis.

## Details

- `modalfrf(x, y, fs, window, opts?)` estimates the receptance transfer functions between the inputs `x` and outputs `y` from Welch averages, and returns `{ frf, frequencies, coherence }` (MATLAB `modalfrf`).
- Outputs that measure an acceleration or a velocity are divided by `-ω²` or `jω` (the `sensor` option); at frequency 0 that limit is finite.
- `overlap` sets the segment overlap.

## Examples

### Basic Examples

```ts
const r = modalfrf([1, 2, 1, 2], [1, 0, 1, 0], 8, 2);
r.frequencies.length; // => 2
```

## See Also

[`modalfit`](../m-1/modalfit.md) fits the modal parameters of these functions.
