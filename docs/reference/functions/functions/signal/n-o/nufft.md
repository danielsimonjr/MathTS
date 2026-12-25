# nufft

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/transforms-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/transforms-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
nufft(x: unknown, t?: readonly number[], f?: readonly number[]): ComplexSplit<number[]>
```

**See Also:** [`bitrevorder`](../b-1/bitrevorder.md) · [`dht`](../d-2/dht.md) · [`digitrevorder`](../d-2/digitrevorder.md) · [`fht`](../f-1/fht.md) · [`fhtoffset`](../f-1/fhtoffset.md) · [`fourierParameters`](../f-3/fourierParameters.md) · [`fwht`](../f-3/fwht.md) · [`idht`](../i-1/idht.md)
<!-- END GENERATED -->

1-D non-uniform discrete Fourier transform.

## Details

- `nufft(x, t?, f?)` computes `Y[j] = Σ x[k] exp(-2πi · t[k] · f[j])`, matching MATLAB `nufft`.
- `t` is the list of sample locations (its length must equal `x.length`, default `0, 1, …`); `f` is the list of query frequencies (default `0, 1/n, …, (n-1)/n`).
- With everything at default the result is a plain DFT.
- The input and both lists are real or complex; the result is `{ re, im }`.

## Examples

### Basic Examples

```ts
const q = nufft([1, 2, 3, 4]);
q.re; // => [10, -2, -2, -2]
q.im; // => [0, 2, 0, -2]
```

### Scope

```ts
nufft([1, 2, 3, 4], [0, 1, 2, 3], [0.25]).re; // => [-2]
```

## See Also

[`nufftn`](nufftn.md) is the multidimensional form, and [`fourierParameters`](../f-3/fourierParameters.md) scales the plain transform.
