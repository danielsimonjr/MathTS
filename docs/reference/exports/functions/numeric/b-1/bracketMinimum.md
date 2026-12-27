# bracketMinimum

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optimize/scalar-roots.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optimize/scalar-roots.ts)

**Surfaces:** functions export

**Usage**

```ts
bracketMinimum(f: (x: number, index: number) => number, xm0Input: number | readonly number[], opts: BracketMinimumOptions = {}): BracketMinimumResult
```

**See Also:** [`LaGuerre`](../l-1/LaGuerre.md) · [`bisect`](bisect.md) · [`bracketRoot`](bracketRoot.md) · [`brenth`](brenth.md) · [`findMinimum`](../f-1/findMinimum.md) · [`findRootElementwise`](../f-1/findRootElementwise.md) · [`fminbnd`](../f-1/fminbnd.md) · [`fzero`](../f-2/fzero.md)
<!-- END GENERATED -->

Elementwise bracketing of a minimum (SciPy `bracket_minimum`).

## Details

- `bracketMinimum(f, xm0)` expands symmetric steps around each start point until `bracket = [xl, xm, xr]` holds `f(xl) >= f(xm) <= f(xr)`, the three-point pattern a golden-section or parabolic method needs.
- The second argument of `f(x, index)` is the element index of the batch, so one call brackets several starting points at once; the result arrays `success`, `status`, `nfev` and `nit` and the pairs `bracket = [xl, xm, xr]` and `fBracket = [f(xl), f(xm), f(xr)]` hold one entry per start point.
- `options.xr0` sets a first step (default `xm0 + 1`), `options.xmin`/`options.xmax` clip the search to a domain, `options.factor` (default `2`) scales each expansion, and `options.maxiter` (default `100`) bounds the expansion. `status: -2` reports a run that stayed unbracketed at the iteration cap or clipped boundary.
- For a root instead of a minimum, [`bracketRoot`](bracketRoot.md) brackets a sign change the same way.

## Examples

### Basic Examples

```ts
const r = bracketMinimum((x, i) => (x - 1) * (x - 1), 0);
r.bracket; // => [[0], [1], [3]]
r.success; // => [true]
```

### Properties and Relations

The returned bracket feeds a 1-D minimizer:

```ts
const r = bracketMinimum((x, i) => (x - 1) * (x - 1), 0);
r.bracket[0][0] <= 1 && 1 <= r.bracket[2][0]; // => true
```

## See Also

[`bracketRoot`](bracketRoot.md) is the root counterpart, [`bracket`](bracket.md) is the un-vectorized single-call form, and [`fminbnd`](../f-1/fminbnd.md) minimizes inside a known interval.
