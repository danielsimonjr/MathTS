# LaGuerre

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optimize/scalar-roots.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optimize/scalar-roots.ts)

**Surfaces:** functions export

**Usage**

```ts
LaGuerre(coeffs: readonly (number | Complex)[], opts?: LaguerreRootsOptions): Complex[]
```

**See Also:** [`bisect`](../b-1/bisect.md) · [`bracketMinimum`](../b-1/bracketMinimum.md) · [`bracketRoot`](../b-1/bracketRoot.md) · [`brenth`](../b-1/brenth.md) · [`findMinimum`](../f-1/findMinimum.md) · [`findRootElementwise`](../f-1/findRootElementwise.md) · [`fminbnd`](../f-1/fminbnd.md) · [`fzero`](../f-2/fzero.md)
<!-- END GENERATED -->

a polynomial by Laguerre's method (Mathcad `polyroots` engine).

## Details

- `LaGuerre(coeffs)` finds every root of the polynomial with coefficients `coeffs` as `Complex` values, sorted by real then imaginary part, using Laguerre iteration with synthetic deflation and a polishing pass on the original polynomial.
- Coefficients are ascending by power by default (`c_0 + c_1 x + ... + c_n x^n`, the Mathcad and `polyval` order); `{ order: 'descending' }` switches to the NumPy `np.roots` order.
- Coefficients may be real numbers or `Complex` instances; `opts.tol` (default `1e-13`), `opts.maxIter` (default `100`) and `opts.polish` (default `true`) tune the run. A polynomial of degree at most `0` returns `[]`.
- Near-real roots are snapped to the real axis; a Mathcad alias `LaGuerre = laguerreRoots` shares the object, and `laguerreRoots` is the same function.

## Examples

### Basic Examples

The roots of `x^2 - 2`:

```ts
LaGuerre([1, 0, -2]).map((r) => r.re); // => [-0.7071067811865476, 0.7071067811865476]
LaGuerre([1, 0, -2]).map((r) => r.im); // => [0, 0]
```

### Possible Issues

Coefficients are read in ascending-power order; a NumPy-style list needs `order: 'descending'`:

```ts
const asc = LaGuerre([1, 0, -2]).map((r) => r.re);
const desc = LaGuerre([1, 0, -2], { order: 'descending' }).map((r) => r.re);
asc; // => [-0.7071067811865476, 0.7071067811865476]
desc; // => [-1.414213562373095, 1.414213562373095]
```

## See Also

[`rootsLegendre`](../r-1/rootsLegendre.md) and its family return the nodes of orthogonal polynomials, and [`complexCos`](../c-1/complexCos.md) shows the `Complex` type these roots use.
