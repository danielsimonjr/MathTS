# fixedQuad

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/quadrature/fixed-and-cotes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/quadrature/fixed-and-cotes.ts)

**Surfaces:** functions export

**Usage**

```ts
fixedQuad(f: (x: number) => number, a: number, b: number, n: number = 5): number
```

**See Also:** [`newtonCotes`](../n/newtonCotes.md)
<!-- END GENERATED -->

Fixed-order Gauss-Legendre quadrature.

## Details

- `fixedQuad(f, a, b, n)` integrates `f` over `[a, b]` with the fixed `n`-point Gauss-Legendre rule, exact for polynomials up to degree `2n - 1`, with no adaptivity.
- The limits must be finite, and `n` a positive point count, or the call throws.

## Examples

### Basic Examples

A degree-2 integrand with 4 points:

```ts
fixedQuad((x) => x * x, 0, 1, 4); // => 0.3333333333333333
```

## See Also

[`clenshawCurtis`](../c-1/clenshawCurtis.md) and [`tanhSinh`](../t-w/tanhSinh.md) are the other fixed rules, and [`integral`](../i/integral.md) adapts.
