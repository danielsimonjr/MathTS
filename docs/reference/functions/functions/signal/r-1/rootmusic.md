# rootmusic

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/linear-prediction/subspace-spectra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/linear-prediction/subspace-spectra.ts)

**Surfaces:** functions export

**Usage**

```ts
rootmusic(x: unknown, p: number, opts?: SubspaceOptions): RootSubspaceResult
```

**See Also:** [`music`](../m-2/music.md) · [`peig`](../p-1/peig.md) · [`pmusic`](../p-1/pmusic.md) · [`rooteig`](rooteig.md)
<!-- END GENERATED -->

Frequencies and powers of complex exponentials by root MUSIC.

## Details

- `rootmusic(x, p, opts?)` returns the angles of the `p` roots of the MUSIC polynomial closest to the unit circle, closest first, as frequencies, together with their powers.
- `p` is the number of complex exponentials: 2 for each real sinusoid, which then gives `f` and `-f` at half the power each.
- The options and input forms are those of `pmusic`, except `nfft` and `onesided`.
- The result is `{ frequencies, powers }`; a frequency lies in `(-fs/2, fs/2]` in the unit of `fs`.

## Examples

### Basic Examples

```ts
const r = rootmusic([0, 1, 0, -1, 0, 1, 0, -1], 2);
r.frequencies; // => [0.25, -0.25]
r.powers; // => [0.25, 0.25]
```

## See Also

[`rooteig`](rooteig.md) weights the noise eigenvectors, and [`pmusic`](../p-1/pmusic.md) gives the pseudospectrum instead.
