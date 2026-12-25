# cplxpair

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/filter-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/filter-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
cplxpair(x: readonly ComplexRootInput[], tol?: number): Complex[]
```

**See Also:** [`bilinearZpk`](../b-1/bilinearZpk.md) · [`lp2bp`](../l/lp2bp.md) · [`lp2bpZpk`](../l/lp2bpZpk.md) · [`lp2bs`](../l/lp2bs.md) · [`lp2bsZpk`](../l/lp2bsZpk.md) · [`lp2hp`](../l/lp2hp.md) · [`lp2hpZpk`](../l/lp2hpZpk.md) · [`lp2lp`](../l/lp2lp.md)
<!-- END GENERATED -->

Sort complex numbers into conjugate pairs.

## Details

- `cplxpair(x, tol?)` returns the sorted array with negative-imaginary partners first and the real values ascending at the end, matching MATLAB `cplxpair`.
- `tol` (default `100 · Number.EPSILON`) is the relative pairing tolerance; a complex value without a partner throws a `RangeError`.

## Examples

### Basic Examples

```ts
const c = cplxpair([new Complex(1, 1), new Complex(1, -1), -1]);
c[0].im; // => -1
```

## See Also

[`buttap`](../b-2/buttap.md) returns poles in this order, and [`digitalFilter`](../d-2/digitalFilter.md) stores the filter coefficients.
