# gaussdesign

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/signal/filters/fir-design-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/signal/filters/fir-design-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
gaussdesign(bt: number, span?: number, sps?: number): number[]
```

**See Also:** [`cfirpm`](../c-1/cfirpm.md) · [`fir1`](../f-2/fir1.md) · [`fir2`](../f-2/fir2.md) · [`fircls`](../f-2/fircls.md) · [`fircls1`](../f-2/fircls1.md) · [`firpm`](../f-2/firpm.md) · [`firpmord`](../f-2/firpmord.md) · [`firtype`](../f-2/firtype.md)
<!-- END GENERATED -->

Gaussian pulse-shaping FIR design.

## Details

- `gaussdesign(bt, span, sps)` returns the `span · sps + 1` symmetric taps of unit energy for the 3-dB bandwidth-time product `bt` (MATLAB `gaussdesign`).
- The taps must have a positive `bt` and integer `span` and `sps`.

## Examples

### Basic Examples

```ts
gaussdesign(0.5, 4, 4).length; // => 17
```

## See Also

[`rcosdesign`](../r-1/rcosdesign.md) is the raised-cosine shaping filter.
