# tfridge

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/time-scale/ridge-tracking.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/time-scale/ridge-tracking.ts)

**Surfaces:** functions export

**Usage**

```ts
tfridge(tfm: TimeFrequencyMatrix, f: SignalInput, penalty = 0, opts?: TfridgeOptions): TfridgeResult
```

<!-- END GENERATED -->

Ridges of a time-frequency matrix.

## Details

- `tfridge(tfm, f, penalty?, opts?)` returns the ridge: the path through the bins with the largest sum of `ln |tfm|` less `penalty` times the squared jumps, computed exactly by dynamic programming (MATLAB `tfridge`).
- `f` is the frequency vector; the option `numFrequencyBins` states the bin count of the matrix when the input is a flat array.
- The result is `{ frequencies, indices }`; further ridges come from the matrix with the previous bins removed.

## Examples

### Basic Examples

```ts
tfridge(
  [
    [1, 2],
    [3, 4],
  ],
  [0.5, 0.5],
  0,
  { numFrequencyBins: 2 }
).indices; // => [[1, 1]]
```

## See Also

[`wsst`](../w-y/wsst.md) squeezes the coefficients onto the ridge instead of tracing it.
