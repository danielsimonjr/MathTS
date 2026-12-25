# peig

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/linear-prediction/subspace-spectra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/linear-prediction/subspace-spectra.ts)

**Surfaces:** functions export

**Usage**

```ts
peig(x: unknown, p: number, opts?: PseudospectrumOptions): PseudospectrumResult
```

**See Also:** [`music`](../m-2/music.md) · [`pmusic`](pmusic.md) · [`rooteig`](../r-1/rooteig.md) · [`rootmusic`](../r-1/rootmusic.md)
<!-- END GENERATED -->

Eigenvector-method pseudospectrum of a signal.

## Details

- `peig(x, p, opts?)` is MUSIC with each noise eigenvector weighted by the reciprocal of its eigenvalue.
- The options, input forms and result shape are those of `pmusic`: `{ pseudospectrum, frequencies, eigenvalues }`.
- The height of a peak marks a frequency; it is not a power.

## Examples

### Basic Examples

```ts
const r = peig([0, 1, 0, -1, 0, 1, 0, -1], 2, { nfft: 8 });
r.pseudospectrum[2] > r.pseudospectrum[0] * 1e30; // => true
```

## See Also

[`pmusic`](pmusic.md) is the unweighted form, and [`rooteig`](../r-1/rooteig.md) returns the frequencies and powers themselves.
