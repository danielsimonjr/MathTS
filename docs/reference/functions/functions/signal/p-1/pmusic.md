# pmusic

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/linear-prediction/subspace-spectra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/linear-prediction/subspace-spectra.ts)

**Surfaces:** functions export

**Usage**

```ts
pmusic(x: unknown, p: number, opts?: PseudospectrumOptions): PseudospectrumResult
```

**See Also:** [`music`](../m-2/music.md) · [`peig`](peig.md) · [`rooteig`](../r-1/rooteig.md) · [`rootmusic`](../r-1/rootmusic.md)
<!-- END GENERATED -->

MUSIC pseudospectrum of a signal.

## Details

- `pmusic(x, p, opts?)` computes `1 / Σ |v_k^H e(f)|²` over the noise eigenvectors of the autocorrelation matrix of `x`.
- `p` is the number of complex exponentials: 2 for each real sinusoid.
- The input is a signal vector, a matrix whose rows are observations (sensor snapshots), or, with `corr: true`, an autocorrelation matrix.
- Options: `fs` (sample rate, default 1), `corr`, `threshold` (at least 1: an eigenvalue below `threshold` times the smallest one is noise even when it is among the `p` largest), `nperseg` (segment length of a vector signal, default `2 p`), `noverlap` (default `nperseg - 1`), `window` (default rectangular), `nfft` (default 256) and `onesided` (default `true` for a real input).
- The result is `{ pseudospectrum, frequencies, eigenvalues }`; the height of a peak is not a power.

## Examples

### Basic Examples

```ts
const r = pmusic([0, 1, 0, -1, 0, 1, 0, -1], 2, { nfft: 8 });
r.frequencies; // => [0, 0.125, 0.25, 0.375, 0.5]
```

### Scope

```ts
const r = pmusic([0, 1, 0, -1, 0, 1, 0, -1], 2, { nfft: 8 });
r.pseudospectrum[2] > r.pseudospectrum[0] * 1e30; // => true
```

## See Also

[`music`](../m-2/music.md) takes given eigenvectors, [`peig`](peig.md) is the weighted form, and [`rootmusic`](../r-1/rootmusic.md) returns the frequencies and powers themselves.
