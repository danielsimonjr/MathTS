# hermeroots

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/hermite-e-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/hermite-e-series.ts)

**Surfaces:** functions export

**Usage**

```ts
hermeroots(c: SeriesOperand): Complex[]
```

**See Also:** [`herme2poly`](herme2poly.md) · [`hermeadd`](hermeadd.md) · [`hermecompanion`](hermecompanion.md) · [`hermeder`](hermeder.md) · [`hermediv`](hermediv.md) · [`hermefit`](hermefit.md) · [`hermefromroots`](hermefromroots.md) · [`hermegauss`](hermegauss.md)
<!-- END GENERATED -->

All roots of a HermiteE series, as `numpy.polynomial.hermite_e.hermeroots`, sorted by real part and then by imaginary part. The roots are eigenvalues of the companion matrix, refined by Newton steps.

## Details

- `c` — Coefficients of `He_0, He_1, ...`, real or complex, in ascending degree.
- Returns the roots as `Complex` numbers; empty for a constant series.

## Examples

### Basic Examples

```ts
hermeroots([1, 2]).map((c) => c.re); // => [-0.5]
hermeroots([1, 2]).map((c) => c.im); // => [0]
```

## See Also

[[`hermeadd`](hermeadd.md)](hermeadd.md), [[`hermesub`](hermesub.md)](hermesub.md), [[`hermemulx`](hermemulx.md)](hermemulx.md), [[`hermemul`](hermemul.md)](hermemul.md) of the same series family.
