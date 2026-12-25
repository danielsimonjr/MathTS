# modwpt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/time-scale/maximal-overlap.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/time-scale/maximal-overlap.ts)

**Surfaces:** functions export

**Usage**

```ts
modwpt(x: SignalInput, wavelet: OrthogonalWavelet = 'fk18', opts?: ModwptOptions): ModwptResult
```

**See Also:** [`modwt`](modwt.md)
<!-- END GENERATED -->

Maximal overlap discrete wavelet packet transform.

## Details

- `modwpt(x, wavelet?, opts?)` divides the frequencies up to `1/2` cycle per sample into `2^level` bands of equal width per level, without subsampling (MATLAB `modwpt`).
- The wavelet is an orthogonal one (`'fk18'` by default); `fullTree` keeps every intermediate level.
- The result is `{ packets, levels, frequencies, energy, relativeEnergy }`, and the packet energies add up to that of the signal.

## Examples

### Basic Examples

```ts
modwpt([0, 1, 0, -1], 'haar', { level: 1 }).packets.length; // => 2
```

## See Also

[`modwt`](modwt.md) keeps the approximation undivided.
