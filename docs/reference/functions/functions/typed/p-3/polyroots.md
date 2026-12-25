# polyroots

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/roots.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/roots.ts)

**Surfaces:** functions export

**Usage**

```ts
polyroots(c: ScalarVectorInput): Complex[]
```

**See Also:** [`poly`](../p-1/poly.md) · [`polyeig`](../p-2/polyeig.md) · [`polyfromroots`](../p-2/polyfromroots.md) · [`roots`](../r-2/roots.md)
<!-- END GENERATED -->

Roots of a polynomial with ascending coefficients, sorted by real part then imaginary part.

## Details

- `c` — Coefficient array (index = power).
- The result is `Complex` values, refined by Newton steps from the companion-matrix eigenvalues.

## Examples

### Basic Examples

```ts
polyroots([-1, 0, 1]).map((c) => c.re); // => [-1, 1]
polyroots([-1, 0, 1]).map((c) => c.im); // => [0, 0]
```

## See Also

[[`roots`](../r-2/roots.md)](../r-2/roots.md) is the MATLAB-spelled form.
