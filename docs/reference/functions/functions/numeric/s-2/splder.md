# splder

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/dierckx-splines/spline-calculus.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/dierckx-splines/spline-calculus.ts)

**Surfaces:** functions export

**Usage**

```ts
splder(tck: TckInput, n?: number): ScalarTck
splder(tck: CurveTckInput, n?: number): ScalarTck | CurveTck
splder(tck: CurveTckInput, n = 1): ScalarTck | CurveTck
```

**See Also:** [`spalde`](spalde.md) · [`splantider`](splantider.md) · [`splinsert`](splinsert.md) · [`splint`](splint.md) · [`sproot`](../s-3/sproot.md)
<!-- END GENERATED -->

Derivative spline (SciPy `splder`).

## Details

- `splder(spl, n?)` differentiates the B-spline tuple once (or `n` times), dropping one order per step and keeping the B-form; zero-order returns the input.

## Examples

### Basic Examples

Differentiate the integrated step spline back to the quadratic:

```ts
splder({ t: [0, 0, 0, 0, 1, 1, 1, 1], c: [0, 0, 0, 0.3333333333333333], k: 3 }); // => { t: [0, 0, 0, 1, 1, 1], c: [0, 0, 1], k: 2 }
```

## See Also

[`splantider`](splantider.md) is the inverse, and [`fnder`](../f-2/fnder.md) is the MATLAB-named variant.
