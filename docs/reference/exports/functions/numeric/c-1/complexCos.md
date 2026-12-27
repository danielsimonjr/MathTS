# complexCos

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/matrix-numerics/complex-matrix-functions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/matrix-numerics/complex-matrix-functions.ts)

**Surfaces:** functions export

**Usage**

```ts
complexCos(z: ComplexValue): ComplexValue
```

**See Also:** [`complexSin`](complexSin.md) · [`cosm`](cosm.md) · [`funm`](../f-2/funm.md) · [`sinm`](../s-2/sinm.md)
<!-- END GENERATED -->

Complex cosine of a `{ re, im }` value.

## Details

- `complexCos(z)` returns `cos(z) = cos(re) cosh(im) - i sin(re) sinh(im)` as a plain `{ re, im }` pair; it is the scalar kernel `funm` uses for the matrix cosine.
- The input accepts any object with numeric `re`/`im` fields.

## Examples

### Basic Examples

```ts
complexCos({ re: 1, im: 0 }).re; // => 0.5403023058681398
complexCos({ re: 0, im: 1 }).re; // => 1.5430806348152437
```

## See Also

[`complexSin`](complexSin.md) is the sine kernel, [`cosm`](cosm.md) builds the matrix cosine on it, and [`funm`](../f-2/funm.md) evaluates general analytic functions of matrices.
