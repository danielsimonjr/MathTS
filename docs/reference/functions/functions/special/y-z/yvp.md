# yvp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/bessel/bessel-y-derivatives-zeros.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/bessel/bessel-y-derivatives-zeros.ts)

**Surfaces:** functions export

**Usage**

```ts
yvp(v: number, z: number, n?: number): number
yvp(v: number, z: Complex, n?: number): Complex
yvp(v: number | Float64Array, z: number | Float64Array, n?: number): Float64Array
yvp(v: BroadcastArg, z: BroadcastArg, n?: number): number[]
yvp(v: BroadcastArg, z: BroadcastArg | Complex, n = 1): number | number[] | Float64Array | Complex
```

**See Also:** [`SphericalHankelH1`](../s-1/SphericalHankelH1.md) · [`SphericalHankelH2`](../s-1/SphericalHankelH2.md) · [`wrightBessel`](../w/wrightBessel.md) · [`y0Zeros`](y0Zeros.md) · [`y1Zeros`](y1Zeros.md) · [`y1pZeros`](y1pZeros.md) · [`ynZeros`](ynZeros.md) · [`ynpZeros`](ynpZeros.md)
<!-- END GENERATED -->

The `n`-th derivative with respect to `z` of the Bessel function of the second kind `Y_v(z)`.

## Details

- The binomial sum `2^-n sum_k (-1)^k C(n, k) Y_{v-n+2k}(z)`; `n = 0` gives `Y_v(z)` itself.
- `n` must be an integer in `[0, 1000]`. The default is `n = 1`, the SciPy `yvp(v, z)` behaviour.
- At `z = 0` with `v >= 0` the result is the one-sided limit from the right, `+Infinity` for odd `n` and `-Infinity` for even; SciPy gives `NaN` there. A real `z < 0` gives `NaN`.
- `v` and `z` may be flat vectors and broadcast; a complex `z` gives a `Complex`.

## Examples

### Basic Examples

```ts
yvp(0, 1); // => 0.7812128213002888
```

### Scope

```ts
yvp(0, 0); // => -Infinity
```

### Possible Issues

```ts
yvp(0, -1); // => NaN
```

## See Also

[`jvp`](../j/jvp.md), [`ynpZeros`](ynpZeros.md).
