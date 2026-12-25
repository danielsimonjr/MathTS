# cepstrogramArray

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/cepstrum.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/cepstrum.ts)

**Surfaces:** functions export

**Usage**

```ts
cepstrogramArray(data: unknown, opts?: CepstrogramOptions): number[][]
```

**See Also:** [`cceps`](cceps.md) · [`ccepstrum`](ccepstrum.md) · [`cepstrum`](cepstrum.md) · [`cepstrumArray`](cepstrumArray.md) · [`icceps`](../i-1/icceps.md) · [`rceps`](../r-1/rceps.md)
<!-- END GENERATED -->

Short-time cepstrogram array.

## Details

- `cepstrogramArray(data, opts?)` partitions the data into overlapping frames of `frameLength` stepped by `hopLength`, applies the analysis `window`, and evaluates `cepstrumArray` on each frame, matching the Wolfram `CepstrogramArray`.

## Examples

### Basic Examples

```ts
cepstrogramArray([1, 2, 3, 4], { frameLength: 2, hopLength: 2 }).length; // => 2
```

## See Also

[`cepstrumArray`](cepstrumArray.md) computes one frame, and [`pspectrum`](../p-2/pspectrum.md) frames a spectrum the same way.
