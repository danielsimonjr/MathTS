# jnjnpZeros

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/bessel/bessel-zeros-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/bessel/bessel-zeros-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
jnjnpZeros(nt: number): JnjnpZeros
```

**See Also:** [`jnpZeros`](jnpZeros.md) · [`jnynZeros`](jnynZeros.md)
<!-- END GENERATED -->

The first `nt` zeros of all the functions `J_n` and `J'_n` for `n = 0, 1, 2, ...`, merged in increasing order.

## Details

- These are the cutoff wave numbers of the modes of a circular waveguide; `scipy.special.jnjnp_zeros`.
- Returns `{ zo, n, m, t }`: `zo` the merged zeros, `n` the order of each, `m` the serial number of each for its function (0 for the zero of `J'_0` at the origin), and `t` the mode, 0 for a zero of `J_n` (TM) and 1 for one of `J'_n` (TE).
- The zero of `J'_0` at the origin is the first entry, and the equal zeros of `J_1` and `J'_0` are both listed, the `J_1` one after the other.

## Examples

### Basic Examples

```ts
jnjnpZeros(3).zo; // => [0, 1.8411837813406593, 2.404825557695773]
jnjnpZeros(3).t; // => [1, 1, 0]
jnjnpZeros(3).m; // => [0, 1, 1]
```

## See Also

[`jnpZeros`](jnpZeros.md), [`jnynZeros`](jnynZeros.md).
