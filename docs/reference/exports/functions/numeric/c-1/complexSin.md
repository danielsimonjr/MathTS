# complexSin

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/matrix-numerics/complex-matrix-functions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/matrix-numerics/complex-matrix-functions.ts)

**Surfaces:** functions export

**Usage**

```ts
complexSin(z: ComplexValue): ComplexValue
```

**See Also:** [`complexCos`](complexCos.md) · [`cosm`](cosm.md) · [`funm`](../f-2/funm.md) · [`sinm`](../s-2/sinm.md)
<!-- END GENERATED -->

Complex sine of a `{ re, im }` value.

## Details

- `complexSin(z)` returns `sin(z) = sin(re) cosh(im) + i cos(re) sinh(im)` as a plain `{ re, im }` pair; it is the scalar kernel `funm` uses for the matrix sine.
- The input accepts any object with numeric `re`/`im` fields.

## Examples

### Basic Examples

```ts
complexSin({ re: 0, im: 1 }).im; // => 1.1752011936438014
```

## See Also

[`complexCos`](complexCos.md) is the cosine kernel, [`sinm`](../s-2/sinm.md) builds the matrix sine on it, and [`funm`](../f-2/funm.md) evaluates general analytic functions of matrices.
