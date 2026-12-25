# ifir

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/equiripple/ceqrip-ifir.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/equiripple/ceqrip-ifir.ts)

**Surfaces:** functions export

**Usage**

```ts
ifir(l: number, type: 'low' | 'high', f: SignalInput, dev: SignalInput): InterpolatedFir
```

**See Also:** [`firceqrip`](../f-2/firceqrip.md) · [`firlp2hp`](../f-2/firlp2hp.md) · [`firlp2lp`](../f-2/firlp2lp.md)
<!-- END GENERATED -->

Interpolated FIR filter.

## Details

- `ifir(l, type, f, dev)` designs `{ h, g }`: a cascade of two filters whose narrow transition comes from a mask that only one of them resolves at a time, so far fewer multiplications run (MATLAB `ifir`).
- `f` is the `[passband, stopband]` edge pair in fractions of Nyquist and `dev = [dp, ds]` the ripples.

## Examples

### Basic Examples

```ts
const f = ifir(2, 'low', [0.2, 0.4], [0.01, 0.001]);
f.h.length; // => 31
```

## See Also

[`firceqrip`](../f-2/firceqrip.md) designs the plain single-stage form.
