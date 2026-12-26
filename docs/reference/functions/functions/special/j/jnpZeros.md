# jnpZeros

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/bessel/bessel-zeros-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/bessel/bessel-zeros-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
jnpZeros(n: number, nt: number): number[]
```

**See Also:** [`jnjnpZeros`](jnjnpZeros.md) · [`jnynZeros`](jnynZeros.md)
<!-- END GENERATED -->

First `nt` positive zeros of the derivative `J'_n(x)`, in increasing order.

## Details

- This is `scipy.special.jnp_zeros(n, nt)` as an array. The order `n` can be a negative integer; the zeros of its absolute value are used.
- The zero of `J'_0` at `x = 0` is not included. Zeros are found by a unit-step sign scan above the order `n`, so no asymptotic guess is needed.

## Examples

### Basic Examples

```ts
jnpZeros(1, 2)[0]; // => 1.8411837813406593
jnpZeros(1, 2)[1]; // => 5.3314427735250325
```

## See Also

[`jnynZeros`](jnynZeros.md), [`jnjnpZeros`](jnjnpZeros.md).
