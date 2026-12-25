# getWindow

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/windows.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/windows.ts)

**Surfaces:** functions export

**Usage**

```ts
getWindow(window: WindowSpec, n: number, paramOrOpts?: number | readonly number[] | GetWindowOptions, opts?: GetWindowOptions): number[]
```

**See Also:** [`blackmanHarrisWindow`](../b-1/blackmanHarrisWindow.md) · [`bohmanWindow`](../b-1/bohmanWindow.md) · [`cosineWindow`](../c-2/cosineWindow.md) · [`exponentialWindow`](../e/exponentialWindow.md) · [`flattopWindow`](../f-2/flattopWindow.md) · [`gaussianWindow`](gaussianWindow.md) · [`kaiserWindow`](../k/kaiserWindow.md) · [`nuttallWindow`](../n-o/nuttallWindow.md)
<!-- END GENERATED -->

Window samples by name or SciPy tuple.

## Details

- `getWindow(window, n, paramOrOpts?, opts?)` builds the window of length `n` for a name or a SciPy tuple `[name, ...params]`, such as `['kaiser', 6]` or `['chebwin', 100]`.
- The classic names (`hamming`, `hann`, `blackman`, `bartlett`, `rectangular`, `boxcar`), the SciPy names (`kaiser`, `kaiser_bessel_derived`, `gaussian`, `tukey`, `blackmanharris`, `nuttall`, `flattop`, `bohman`, `parzen`, `cosine`, `exponential`, `barthann`, `triang`, `chebwin`, `dpss`, `taylor`, `general_cosine`, `general_gaussian`, `general_hamming`, `lanczos`), the MATLAB names (`barthannwin`, `gausswin`, `taylorwin`), the Mathcad names (`costaper`, `taprect`) and the Wolfram names (`blackmannuttall`, `cauchy`, `connes`, `dirichlet`, `hann_poisson`, `poisson`, `welch`) are all supported.
- `{ fftbins: true }` (or `{ periodic: true }`, `{ sym: false }`) builds the DFT-periodic form; the default is symmetric.
- A numeric third argument is the window parameter of a string name.

## Examples

### Basic Examples

```ts
getWindow('hamming', 4); // => [0.08, 0.77, 0.77, 0.08]
```

### Scope

```ts
getWindow(['chebwin', 100], 4).length; // => 4
```

## See Also

[`kaiserWindow`](../k/kaiserWindow.md) and the other explicit window functions build the same windows with named parameters.
