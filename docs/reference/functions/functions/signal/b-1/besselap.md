# besselap

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/iir-advanced.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/iir-advanced.ts)

**Surfaces:** functions export

**Usage**

```ts
besselap(N: number, norm: BesselNorm = 'phase'): ZpkFilter
```

**See Also:** [`BesselFilterModel`](BesselFilterModel.md) · [`bessel`](bessel.md) · [`besself`](besself.md) · [`iirdesign`](../i-1/iirdesign.md) · [`iirfilter`](../i-1/iirfilter.md) · [`impinvar`](../i-3/impinvar.md)
<!-- END GENERATED -->

Analog Bessel/Thomson prototype.

## Details

- `besselap(N, norm?)` returns `{ z, p, k }` of the order-`N` analog lowpass with maximally flat group delay, matching `scipy.signal.besselap`.
- `norm` selects the normalization: `'phase'` (default, matched high-frequency asymptotes with `k = 1`), `'delay'` (unit group delay at DC, MATLAB and the Wolfram Language) or `'mag'` (-3 dB at 1 rad/s).

## Examples

### Basic Examples

```ts
besselap(2, 'phase').p.length; // => 2
```

## See Also

[`BesselFilterModel`](BesselFilterModel.md) holds both the transfer-function and prototype forms.
