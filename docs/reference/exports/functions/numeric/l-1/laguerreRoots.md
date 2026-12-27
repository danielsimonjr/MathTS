# laguerreRoots

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optimize/scalar-roots.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optimize/scalar-roots.ts)

**Surfaces:** functions export

**Usage**

```ts
laguerreRoots(coeffs: readonly (number | Complex)[], opts: LaguerreRootsOptions = {}): Complex[]
```

**See Also:** [`LaGuerre`](LaGuerre.md) · [`bisect`](../b-1/bisect.md) · [`bracketMinimum`](../b-1/bracketMinimum.md) · [`bracketRoot`](../b-1/bracketRoot.md) · [`brenth`](../b-1/brenth.md) · [`findMinimum`](../f-1/findMinimum.md) · [`findRootElementwise`](../f-1/findRootElementwise.md) · [`fminbnd`](../f-1/fminbnd.md)
<!-- END GENERATED -->

Complex roots of a polynomial by Laguerre's method (Mathcad `polyroots` engine).

## Details

- `laguerreRoots(coeffs, opts?)` finds every root of the polynomial whose ascending-power coefficients are `coeffs`, via Laguerre iteration with deflation and a final polish; the result is `Complex` instances sorted by real then imaginary part.
- `{ order: 'descending' }` reads the coefficients highest-first (NumPy `np.roots` order); `opts.tol` (default `1e-13`), `maxIter` (default `100`) and `polish` (default `true`) tune the run.
- A degree-`0` polynomial returns `[]`; near-real roots snap to the real axis.

## Examples

### Basic Examples

```ts
laguerreRoots([1, 0, -2]).map((r) => r.re); // => [-0.7071067811865476, 0.7071067811865476]
```

## See Also

[`LaGuerre`](LaGuerre.md) is the Mathcad-named alias of the same function, and the `roots*` family returns orthogonal-polynomial nodes.
