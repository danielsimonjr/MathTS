# jnynZeros

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/bessel/bessel-zeros-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/bessel/bessel-zeros-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
jnynZeros(n: number, nt: number): JnynZeros
```

**See Also:** [`jnjnpZeros`](jnjnpZeros.md) · [`jnpZeros`](jnpZeros.md)
<!-- END GENERATED -->

First `nt` positive zeros of `J_n`, `J'_n`, `Y_n` and `Y'_n`.

## Details

- Returns `{ jn, jnp, yn, ynp }`, the SciPy `jnyn_zeros(n, nt)` tuple `(jn, jnp, yn, ynp)` expressed as an object. All four lists have length `nt`.
- A negative integer order uses the zeros of its absolute value.

## Examples

### Basic Examples

```ts
jnynZeros(0, 2).jn[0]; // => 2.404825557695773
jnynZeros(0, 2).ynp[0]; // => 2.197141326031017
```

### Scope

```ts
jnynZeros(0, 2).jn.length; // => 2
```

## See Also

[`jnpZeros`](jnpZeros.md), [`ynZeros`](../y-z/ynZeros.md).
