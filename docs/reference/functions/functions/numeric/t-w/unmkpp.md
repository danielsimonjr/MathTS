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

Take a pp form apart (MATLAB `unmkpp`).

## Details

- `unmkpp(pp)` returns the `{ breaks, coefs, pieces, order, dim }` parts of the piecewise-polynomial form — the inverse of `mkpp`.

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
);
// => { breaks: [0, 1, 2], coefs: [[1, 0, 0], [1, 0, 1]], pieces: 2, order: 3, dim: 1 }
```

## See Also

[`mkpp`](../m/mkpp.md) assembles the form, and [`fnbrk`](../f-2/fnbrk.md) reads one part at a time.

Take a pp form apart (MATLAB [`unmkpp`](unmkpp.md)).

## Details

- `unmkpp(pp)` returns the `{ breaks, coefs, pieces, order, dim }` parts of the piecewise-polynomial form — the inverse of `mkpp`.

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
);
// => { breaks: [0, 1, 2], coefs: [[1, 0, 0], [1, 0, 1]], pieces: 2, order: 3, dim: 1 }
```

## See Also

[`mkpp`](../m/mkpp.md) assembles the form, and [`fnbrk`](../f-2/fnbrk.md) reads one part at a time.
