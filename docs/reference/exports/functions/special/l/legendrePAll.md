# legendrePAll

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/legendre-sequences.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/legendre-sequences.ts)

**Surfaces:** functions export

**Usage**

```ts
legendrePAll(n: number, z: number, options?: LegendrePAllOptions): number[][]
legendrePAll(n: number, z: Complex, options?: LegendrePAllOptions): Complex[][]
legendrePAll(n: number, z: readonly number[] | Float64Array, options?: LegendrePAllOptions): number[][][]
legendrePAll(n: number, z: number | Complex | readonly number[] | Float64Array, options: LegendrePAllOptions = {}): number[][] | Complex[][] | number[][][]
```

**See Also:** [`legendrePolynomial`](legendrePolynomial.md) · [`lqmn`](lqmn.md) · [`lqn`](lqn.md)
<!-- END GENERATED -->

Legendre polynomials and derivatives of every degree up to `n`.

## Details

- `legendrePAll(n, z)` returns `[P_0(z), ..., P_n(z)]`; default form is one row (`diffN: 0`). With `{ diffN: k }` row `k` holds the `k`-th derivatives. Complex `z` is supported; the Gegenbauer recurrence gives each row.

## Examples

### Basic Examples

```ts
legendrePAll(2, 0.5)[0]; // => [1, 0.5, -0.125]
legendrePAll(2, 0.5, { diffN: 1 })[1]; // => [0, 1, 1.5]
```

## See Also

[`lqn`](lqn.md).
