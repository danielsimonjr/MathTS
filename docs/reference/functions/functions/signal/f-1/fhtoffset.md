# fhtoffset

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/transforms-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/transforms-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
fhtoffset(dln: number, mu: number, initial: number = 0, bias: number = 0): number
```

**See Also:** [`bitrevorder`](../b-1/bitrevorder.md) · [`dht`](../d-2/dht.md) · [`digitrevorder`](../d-2/digitrevorder.md) · [`fht`](fht.md) · [`fourierParameters`](../f-3/fourierParameters.md) · [`fwht`](../f-3/fwht.md) · [`idht`](../i-1/idht.md) · [`ifht`](../i-1/ifht.md)
<!-- END GENERATED -->

Optimal logarithmic offset for `fht` and `ifht`.

## Details

- `fhtoffset(dln, mu, initial?, bias?)` returns the offset closest to `initial` that satisfies Hamilton's low-ringing condition, matching `scipy.fft.fhtoffset`.
- `dln` is the logarithmic spacing and must be positive; `mu` is the order of the Hankel transform; `bias` is a power-law bias exponent (default 0).
- A `NaN` in any argument gives `NaN` back.

## Examples

### Basic Examples

```ts
fhtoffset(0.1, 0.5); // => -0.027642801500698512
```

## See Also

[`fht`](fht.md) and [`ifht`](../i-1/ifht.md) take the offset as their fourth argument.
