# fht

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/transforms-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/transforms-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
fht(a: number[], dln: number, mu: number, offset?: number, bias?: number): number[]
fht(a: number[][], dln: number, mu: number, offset?: number, bias?: number): number[][]
fht(a: unknown, dln: number, mu: number, offset?: number, bias?: number): unknown
fht(a: unknown, dln: number, mu: number, offset: number = 0, bias: number = 0): unknown
```

**See Also:** [`bitrevorder`](../b-1/bitrevorder.md) · [`dht`](../d-2/dht.md) · [`digitrevorder`](../d-2/digitrevorder.md) · [`fhtoffset`](fhtoffset.md) · [`fourierParameters`](../f-3/fourierParameters.md) · [`fwht`](../f-3/fwht.md) · [`idht`](../i-1/idht.md) · [`ifht`](../i-1/ifht.md)
<!-- END GENERATED -->

Fast Hankel Transform of a logarithmically spaced sequence (FFTLog).

## Details

- `fht(a, dln, mu, offset?, bias?)` applies the FFTLog algorithm (Hamilton) to a logarithmically spaced sequence along its last axis, matching `scipy.fft.fht`.
- `dln` is the uniform logarithmic spacing of the transform and must be positive; `mu` is the order of the Hankel transform (any real number).
- `offset` (default 0) is the logarithmic offset; `fhtoffset` computes the offset with the least low-ringing condition. `bias` is a power-law bias exponent (default 0).
- The input is a vector, or an N-D array transformed along the last axis.

## Examples

### Basic Examples

```ts
const F = fht([1, 2, 3, 4], Math.log(4) / 4, 0);
F; // => [1.0559682312925953, 2.532417374164851, 3.884390587811739, 2.527223806730815]
```

### Properties & Relations

```ts
const F = fht([1, 2, 3, 4], Math.log(4) / 4, 0);
ifht(F, Math.log(4) / 4, 0); // => [1, 2, 3, 4]
```

## See Also

[`ifht`](../i-1/ifht.md) inverts it, and [`fhtoffset`](fhtoffset.md) computes the low-ringing offset.
