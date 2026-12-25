# modalsd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/vibration/modal-parameters.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/vibration/modal-parameters.ts)

**Surfaces:** functions export

**Usage**

```ts
modalsd(frf: FrequencyResponses, f: SignalInput, fs: number, opts?: ModalsdOptions): StabilizationPole[][]
```

**See Also:** [`modalfit`](modalfit.md)
<!-- END GENERATED -->

Stabilization diagram of modal analysis.

## Details

- `modalsd(frf, f, fs, opts?)` fits the models with 1, 2, …, `maxModes` modes to the frequency-response functions and returns the pole clusters of each order (MATLAB `modalsd`): the poles of the structure stay in place as the order grows and those of the noise move.

## Examples

### Basic Examples

```ts
const fs16 = [];
for (let k = 0; k < 12; k++) fs16.push(k * 0.5);
const d = modalsd(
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
  16
);
d[0].length; // => 0
```

## See Also

[`modalfit`](../m-1/modalfit.md) is the single-order fit behind it.
