# lqmn

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/legendre-sequences.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/legendre-sequences.ts)

**Surfaces:** functions export

**Usage**

```ts
lqmn(m: number, n: number, z: number): Sequence<number[]>
lqmn(m: number, n: number, z: Complex): Sequence<Complex[]>
lqmn(m: number, n: number, z: number | Complex): Sequence<number[]> | Sequence<Complex[]>
```

**See Also:** [`legendrePAll`](legendrePAll.md) · [`legendrePolynomial`](legendrePolynomial.md) · [`lqn`](lqn.md)
<!-- END GENERATED -->

Associated Legendre functions of the second kind `Q_j^i`, orders `i = 0..m`, degrees `j = 0..n`, with derivatives.

## Details

- `lqmn(m, n, z)` returns a `Sequence` keyed by derivative order, each holding the `Q` values (`i` may exceed `j`, as in SciPy). Type 2 form below 1, type 3 above with the principal root.

## Examples

### Basic Examples

```ts
lqmn(1, 1, 0.5)[0][0][0]; // => 0.5493061443340549
lqmn(1, 1, 0.5)[0][1][0]; // => -1.1547005383792515
```

## See Also

[`lqn`](lqn.md).
