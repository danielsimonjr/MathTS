# mkpp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/numeric/splines-and-interpolation/ppoly.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/numeric/splines-and-interpolation/ppoly.ts)

**Surfaces:** functions export

**Usage**

```ts
mkpp(breaks: SplineVectorInput, coefs: readonly (readonly number[])[] | readonly number[], d?: number): PPForm
```

**See Also:** [`ppmak`](../p/ppmak.md) · [`ppval`](../p/ppval.md) · [`unmkpp`](../t-w/unmkpp.md)
<!-- END GENERATED -->

Build a piecewise-polynomial form (MATLAB `mkpp`).

## Details

- `mkpp(breaks, coefs, order?)` assembles the `pp` form from the break list and the per-piece coefficient rows (highest power first), with `order` overriding the row width.
- `ppval` and the `fn*` suite read the form; the constructor validates equal-width coefficient rows and at least one piece.

## Examples

### Basic Examples

Build the parabola pieces and evaluate:

```ts
const pp = mkpp(
  [0, 1, 2],
  [
    [0, 0, 0],
    [1, 0, 1],
  ]
);
ppval(pp, 1.5); // => 1.25
```

## See Also

[`unmkpp`](../t-w/unmkpp.md) is the inverse, [`ppval`](../p/ppval.md) evaluates, and [`spline`](../s-2/spline.md)/[`csape`](../c-1/csape.md) construct from data.
