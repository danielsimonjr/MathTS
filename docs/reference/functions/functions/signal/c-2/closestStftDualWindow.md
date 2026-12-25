# closestStftDualWindow

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/spectral/short-time-fft.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/spectral/short-time-fft.ts)

**Surfaces:** functions export

**Usage**

```ts
closestStftDualWindow(win: unknown, hop: number, desiredDual?: unknown, opts?: { scaled?: boolean }): ClosestDualWindowResult
```

<!-- END GENERATED -->

Dual window of an STFT.

## Details

- `closestStftDualWindow(win, hop, desiredDual?, opts?)` returns the dual window that inverts the STFT of `win` with the `hop` and lies closest to `alpha` times `desiredDual`, solving the least-squares fit over the invertible windows (SciPy `closest_STFT_dual_window`).
- The result is `{ dual, alpha }`; the scale is 1 when `{ scaled: false }`.

## Examples

### Basic Examples

```ts
closestStftDualWindow([1, 1, 1, 1], 2).dual.length; // => 4
```

## See Also

[`istft`](../i-3/istft.md) is the consumer of the dual window.
