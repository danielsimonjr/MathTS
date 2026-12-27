# unmkpp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/numeric/splines-and-interpolation/ppoly.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/numeric/splines-and-interpolation/ppoly.ts)

**Surfaces:** functions export

**Usage**

```ts
unmkpp(pp: PPForm | PPoly): UnmkppResult
```

**See Also:** [`mkpp`](../m/mkpp.md) · [`ppmak`](../p/ppmak.md) · [`ppval`](../p/ppval.md)
<!-- END GENERATED -->

Extract the coefficients and breakpoints of a piecewise polynomial.

## Details

- The result contains `breaks` and `coefs` along with the number of pieces (`pieces`), polynomial order (`order`) and output dimension (`dim`). Each coefficient row describes one interval in the scalar case.

## Examples

### Basic Examples

```ts
unmkpp(
  mkpp(
    [0, 1, 2],
    [
      [1, 0, 0],
      [1, 0, 1],
    ]
  )
); // => { breaks: [0, 1, 2], coefs: [[1, 0, 0], [1, 0, 1]], pieces: 2, order: 3, dim: 1 }
```

## See Also

[`mkpp`](../m/mkpp.md) assembles the form, and [`fnbrk`](../f-2/fnbrk.md) reads one part at a time.
