# roots

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/roots.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/roots.ts)

**Surfaces:** functions export

**Usage**

```ts
roots(p: ScalarVectorInput): Complex[]
```

**See Also:** [`poly`](../p-1/poly.md) · [`polyeig`](../p-2/polyeig.md) · [`polyfromroots`](../p-2/polyfromroots.md) · [`polyroots`](../p-3/polyroots.md)
<!-- END GENERATED -->

Roots of a polynomial given highest-degree-first (`numpy.roots`).

## Details

- `c` — Coefficients with the leading coefficient first.
- The result is `Complex` values sorted by real part then imaginary part.

## Examples

### Basic Examples

```ts
roots([1, 0, 1]).map((c) => c.re); // => [0, 0]
roots([1, 0, 1]).map((c) => c.im); // => [1, -1]
```

## See Also

[[`polyroots`](../p-3/polyroots.md)](../p-3/polyroots.md) reads ascending coefficients instead.
