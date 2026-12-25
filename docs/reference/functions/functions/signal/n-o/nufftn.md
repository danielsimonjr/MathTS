# nufftn

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/transforms-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/transforms-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
nufftn(x: unknown, t: readonly (readonly number[])[], f: readonly (readonly number[])[]): ComplexSplit<number[]>
```

**See Also:** [`bitrevorder`](../b-1/bitrevorder.md) · [`dht`](../d-2/dht.md) · [`digitrevorder`](../d-2/digitrevorder.md) · [`fht`](../f-1/fht.md) · [`fhtoffset`](../f-1/fhtoffset.md) · [`fourierParameters`](../f-3/fourierParameters.md) · [`fwht`](../f-3/fwht.md) · [`idht`](../i-1/idht.md)
<!-- END GENERATED -->

Multidimensional non-uniform discrete Fourier transform.

## Details

- `nufftn(x, t, f)` computes `Y[j] = Σ x[k] exp(-2πi · dot(t[k], f[j]))`, matching MATLAB `nufftn`.
- `x` holds the `n` sample values; `t` is the `n x D` matrix of sample coordinates and `f` the `m x D` matrix of query frequency rows.
- The result is `{ re, im }` with one value for each query row.

## Examples

### Basic Examples

```ts
nufftn(
  [1, 2],
  [
    [0, 0],
    [1, 1],
  ],
  [[0, 0]]
).re; // => [3]
```

### Scope

```ts
nufftn(
  [1, 2],
  [
    [0, 0],
    [1, 1],
  ],
  [[0.5, 0]]
).re; // => [-1]
```

## See Also

[`nufft`](nufft.md) is the one-dimensional form.
