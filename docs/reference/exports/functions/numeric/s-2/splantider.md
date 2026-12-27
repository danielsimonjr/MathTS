# splantider

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/dierckx-splines/spline-calculus.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/dierckx-splines/spline-calculus.ts)

**Surfaces:** functions export

**Usage**

```ts
splantider(tck: TckInput, n?: number): ScalarTck
splantider(tck: CurveTckInput, n?: number): ScalarTck | CurveTck
splantider(tck: CurveTckInput, n = 1): ScalarTck | CurveTck
```

**See Also:** [`spalde`](spalde.md) · [`splder`](splder.md) · [`splinsert`](splinsert.md) · [`splint`](splint.md) · [`sproot`](../s-3/sproot.md)
<!-- END GENERATED -->

Antiderivative spline via splprep-style calculus (SciPy `splantider`).

## Details

- `splantider(spl, x0?)` returns the spline whose derivative is the input spline, integrating from `x0` (or the left knot) outward — the SciPy-style companion of `splder` that keeps the B-form.

## Examples

### Basic Examples

Integrate the quadratic step spline and differentiate back:

```ts
const F = splantider({ t: [0, 0, 0, 1, 1, 1], c: [0, 0, 1], k: 2 });
splev(1, F); // => 0.3333333333333333
```

## See Also

[`splder`](splder.md) is the inverse operation, and [`fnint`](../f-2/fnint.md) the MATLAB-named integral.
