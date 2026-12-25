# windowFunction

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/signal-processing/windows.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/signal-processing/windows.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
windowFunction(n: i32 | string, type?: string | i32, opts?: WindowFunctionOptions): number[]
```

<!-- END GENERATED -->

Window function of a named type and length, symmetric by default.

## Details

- `n`, `type` — Length and window name (either argument order works).
- `opts` — `{ periodic, sym }` picks the DFT-periodic or symmetric window.

## Examples

### Basic Examples

```ts
windowFunction(4, 'hann'); // => [0, 0.7499999999999999, 0.7500000000000002, 0]
```

## See Also

[`welchPSD`](welchPSD.md) and [[`spectrogram`](../s-2/spectrogram.md)](../s-2/spectrogram.md) apply windows.
