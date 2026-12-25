# maxflat

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/fir-design-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/fir-design-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
maxflat(nb: number, na: number, wn: number): BaFilter
```

**See Also:** [`cfirpm`](../c-1/cfirpm.md) · [`fir1`](../f-2/fir1.md) · [`fir2`](../f-2/fir2.md) · [`fircls`](../f-2/fircls.md) · [`fircls1`](../f-2/fircls1.md) · [`firpm`](../f-2/firpm.md) · [`firpmord`](../f-2/firpmord.md) · [`firtype`](../f-2/firtype.md)
<!-- END GENERATED -->

Generalized Butterworth (maximally flat) filter design.

## Details

- `maxflat(nb, na, wn)` designs the digital maximally flat lowpass of `nb` zeros and `na` poles at the cutoff `wn` (MATLAB `maxflat`).
- `na = 0` designs the linear-phase FIR (`{ b, a: [1] }`), `na = nb` the standard `butter` filter, and other combinations the generalized IIR with unity DC gain and zero Nyquist gain.

## Examples

### Basic Examples

```ts
maxflat(4, 0, 0.4).b.length; // => 5
```

## See Also

[`butter`](../b-2/butter.md) is the `na = nb` case.
