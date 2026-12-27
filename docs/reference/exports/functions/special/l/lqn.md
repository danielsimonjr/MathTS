# lqn

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/legendre-sequences.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/legendre-sequences.ts)

**Surfaces:** functions export

**Usage**

```ts
lqn(n: number, z: number): Sequence<number>
lqn(n: number, z: Complex): Sequence<Complex>
lqn(n: number, z: number | Complex): Sequence<number> | Sequence<Complex>
```

**See Also:** [`legendrePAll`](legendrePAll.md) · [`legendrePolynomial`](legendrePolynomial.md) · [`lqmn`](lqmn.md)
<!-- END GENERATED -->

Legendre functions of the second kind `Q_0..Q_n` and their derivatives.

## Details

- `lqn(n, z)` returns `[values, derivatives]`, first kind only, at `z` away from `+-1`.

## Examples

### Basic Examples

```ts
lqn(1, 0.5)[0][0]; // => 0.5493061443340549
lqn(1, 0.5)[0][1]; // => -0.7253469278329725
```

## See Also

[`lqmn`](lqmn.md), [`legendrePAll`](legendrePAll.md).
