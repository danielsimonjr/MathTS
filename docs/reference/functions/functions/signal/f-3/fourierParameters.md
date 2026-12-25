# fourierParameters

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/transforms-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/transforms-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
fourierParameters(x: unknown, params: readonly [number, number] = [0, 1], inverse: boolean = false): ComplexSplit<number[]>
```

**See Also:** [`bitrevorder`](../b-1/bitrevorder.md) · [`dht`](../d-2/dht.md) · [`digitrevorder`](../d-2/digitrevorder.md) · [`fht`](../f-1/fht.md) · [`fhtoffset`](../f-1/fhtoffset.md) · [`fwht`](fwht.md) · [`idht`](../i-1/idht.md) · [`ifht`](../i-1/ifht.md)
<!-- END GENERATED -->

Discrete Fourier transform with `FourierParameters -> [a, b]`.

## Details

- `fourierParameters(x, params?, inverse?)` computes `X[k] = n^((a - 1) / 2) Σ x[j] exp(i b 2πjk / n)`, matching the `FourierParameters` convention of the Wolfram Language.
- The parameters are `[0, 1]` (default: the unitary transform), `[1, -1]` (signal processing, `numpy.fft.fft`) or `[-1, 1]` (data analysis, `numpy.fft.ifft`).
- `inverse: true` computes the matching inverse transform (it uses `[-a, -b]`).
- The input is a real or complex 1-D array; the result is `{ re, im }`.

## Examples

### Basic Examples

```ts
const q = fourierParameters([1, 2, 3, 4]);
q.re; // => [5, -1, -1, -1]
q.im; // => [0, -1, 0, 1]
```

### Scope

```ts
fourierParameters([1, 2, 3, 4], [1, -1]).re; // => [10, -2, -2, -2]
```

## See Also

[`nufft`](../n-o/nufft.md) evaluates the transform at arbitrary frequencies.
