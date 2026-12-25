# rooteig

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/linear-prediction/subspace-spectra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/linear-prediction/subspace-spectra.ts)

**Surfaces:** functions export

**Usage**

```ts
rooteig(x: unknown, p: number, opts?: SubspaceOptions): RootSubspaceResult
```

**See Also:** [`music`](../m-2/music.md) · [`peig`](../p-1/peig.md) · [`pmusic`](../p-1/pmusic.md) · [`rootmusic`](rootmusic.md)
<!-- END GENERATED -->

Frequencies and powers of complex exponentials by the root eigenvector method.

## Details

- `rooteig(x, p, opts?)` is root MUSIC with the noise eigenvectors weighted by the reciprocal of their eigenvalues.
- The options and input forms are those of `pmusic`, except `nfft` and `onesided`.
- The result is `{ frequencies, powers }`.

## Examples

### Basic Examples

```ts
const r = rooteig([0, 1, 0, -1, 0, 1, 0, -1], 2);
r.frequencies; // => [0.25, -0.25]
r.powers; // => [0.25, 0.25]
```

## See Also

[`rootmusic`](rootmusic.md) is the unweighted form, and [`peig`](../p-1/peig.md) gives the pseudospectrum instead.
