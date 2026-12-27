# clenshawCurtis

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/quadrature/rules-and-multiple-integrals.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/quadrature/rules-and-multiple-integrals.ts)

**Surfaces:** functions export

**Usage**

```ts
clenshawCurtis(f: (x: number) => number, a: number, b: number, n: number): number
```

**See Also:** [`dblquad`](../d/dblquad.md) · [`integral2`](../i/integral2.md) · [`integral3`](../i/integral3.md) · [`nquad`](../n/nquad.md) · [`quad2d`](../q/quad2d.md) · [`tanhSinh`](../t-w/tanhSinh.md) · [`tplquad`](../t-w/tplquad.md)
<!-- END GENERATED -->

Clenshaw-Curtis quadrature of a scalar integrand.

## Details

- `clenshawCurtis(f, a, b, n)` integrates `f` from `a` to `b` with the Clenshaw-Curtis rule on `n` Chebyshev points; `n` is rounded up to the next even value when odd.
- Both limits must be finite, `n` an integer of at least 2, and `f` a function, or the call throws.

## Examples

### Basic Examples

```ts
clenshawCurtis((x) => x ** 4, -1, 1, 8); // => 0.4000000000000001
```

## See Also

[`tanhSinh`](../t-w/tanhSinh.md) and [`romb`](../r-1/romb.md) are the other high-order scalar rules, [`simpsonSamples`](../s-1/simpsonSamples.md) works on samples, and [`quadgk`](../q/quadgk.md) adapts instead.
