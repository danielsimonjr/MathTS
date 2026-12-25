# modalfit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/vibration/modal-parameters.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/vibration/modal-parameters.ts)

**Surfaces:** functions export

**Usage**

```ts
modalfit(frf: FrequencyResponses, f: SignalInput, fs: number, modes: number, opts?: ModalfitOptions): ModalfitResult
```

**See Also:** [`modalsd`](modalsd.md)
<!-- END GENERATED -->

Modal parameters from frequency-response functions.

## Details

- `modalfit(frf, f, fs, mnum, opts?)` fits `mnum` modes to the frequency-response functions measured on the equal-step frequency grid `f`, and returns `{ frequencies, dampingRatios, modeShapes, frf }` (MATLAB `modalfit`).
- The pole pairs are common to all outputs and inputs; a linear least-squares fit gives the mode shapes, and the reconstructed responses of the modal model.
- `frequencyRange` restricts the bins the fit uses, and the frf layout is `[frequency][output][input]`.

## Examples

### Basic Examples

```ts
const fs16 = [];
for (let k = 0; k < 12; k++) fs16.push(k * 0.5);
const m = modalfit(
  [
    [[1], [2]],
    [[1], [2]],
    [[1], [2]],
    [[1], [2]],
    [[1], [2]],
    [[1], [2]],
    [[1], [2]],
    [[1], [2]],
    [[1], [2]],
    [[1], [2]],
    [[1], [2]],
    [[1], [2]],
  ],
  fs16,
  16,
  1
);
m.dampingRatios.length; // => 0
```

## See Also

[`modalsd`](../m-1/modalsd.md) tests how many modes the data holds.
