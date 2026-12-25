# dpss

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/windows-extra-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/windows-extra-families.ts)

**Surfaces:** functions export

**Usage**

```ts
dpss(n: number, nw: number, kmaxOrOpts?: number | DpssOptions, opts?: DpssOptions): number[] | number[][] | DpssResult
```

**See Also:** [`barthann`](../b-1/barthann.md) · [`barthannwin`](../b-1/barthannwin.md) · [`bartlettHannWindow`](../b-1/bartlettHannWindow.md) · [`blackmanNuttallWindow`](../b-1/blackmanNuttallWindow.md) · [`cauchyWindow`](../c-1/cauchyWindow.md) · [`chebwin`](../c-1/chebwin.md) · [`connesWindow`](../c-2/connesWindow.md) · [`costaper`](../c-2/costaper.md)
<!-- END GENERATED -->

Discrete Prolate Spheroidal Sequences (Slepian tapers).

## Details

- `dpss(n, nw, kmaxOrOpts?, opts?)` solves Slepian's commuting symmetric tridiagonal eigenproblem and returns the `kmax` tapers of the highest spectral concentration.
- `nw = M · W` is the standardized half-bandwidth, with `0 < nw < n / 2`; `kmax` (default 1) runs from 1 to `n`.
- The tapers carry the Percival-Walden sign convention.
- The default result is a single taper for `kmax: 1` (or a matrix `[kmax][n]` otherwise); `{ returnRatios: true }` returns `{ windows, ratios }` with the exact spectral concentration ratios.
- `norm` is `2` (default with several tapers; each vector has norm 2), `'approximate'` (default for one taper) or `'subsample'`; `opts` also carries `sym` (default `true`).

## Examples

### Basic Examples

```ts
dpss(8, 2).length; // => 8
```

### Scope

```ts
dpss(8, 2, 3, { returnRatios: true }).ratios.length; // => 3
```

## See Also

`multitaper` averages spectra over the tapers of many windows.
