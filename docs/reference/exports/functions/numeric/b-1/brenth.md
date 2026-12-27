# brenth

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optimize/scalar-roots.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optimize/scalar-roots.ts)

**Surfaces:** functions export

**Usage**

```ts
brenth(f: (x: number) => number, a: number, b: number, opts?: BracketRootFinderOptions & { fullOutput?: false }): number
brenth(f: (x: number) => number, a: number, b: number, opts: BracketRootFinderOptions & { fullOutput: true }): { root: number; results: RootResults }
brenth(f: (x: number) => number, a: number, b: number, opts: BracketRootFinderOptions = {}): number | { root: number; results: RootResults }
```

**See Also:** [`LaGuerre`](../l-1/LaGuerre.md) · [`bisect`](bisect.md) · [`bracketMinimum`](bracketMinimum.md) · [`bracketRoot`](bracketRoot.md) · [`findMinimum`](../f-1/findMinimum.md) · [`findRootElementwise`](../f-1/findRootElementwise.md) · [`fminbnd`](../f-1/fminbnd.md) · [`fzero`](../f-2/fzero.md)
<!-- END GENERATED -->

Root of a scalar function by Brent's method with hyperbolic extrapolation.

## Details

- `brenth(f, a, b)` combines an inverse quadratic interpolation step with a hyperbolic extrapolation (Dekker-Kahan) inside the bracket `[a, b]`, which must satisfy `f(a) * f(b) <= 0`.
- The tolerances and output match [`bisect`](bisect.md): `options.xtol` (default `2e-12`), `options.rtol` (default `4 * Number.EPSILON`), `options.maxiter` (default `100`), and `fullOutput: true` returns `{ root, results }`.
- Brent's method typically converges in a handful of iterations for smooth functions where bisection needs dozens.

## Examples

### Basic Examples

```ts
brenth((x) => x * x - 2, 0, 2); // => 1.4142135623730965
```

Full output reports the method and call counts:

```ts
brenth((x) => x * x - 2, 0, 2, { fullOutput: true }).results.method; // => 'brenth'
```

## See Also

[`bisect`](bisect.md) is the pure bisection baseline, [`toms748`](../t-w/toms748.md) runs a related scheme with two inverse-interpolation steps, and [`fzero`](../f-2/fzero.md) is the MATLAB-style dispatcher around these.
