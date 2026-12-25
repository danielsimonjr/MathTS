# ihtrans

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/integral-transforms/hilbert-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/integral-transforms/hilbert-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
ihtrans(expr: string, x = 'x', t = 't'): string
```

**See Also:** [`InverseHilbertTransform`](InverseHilbertTransform.md) · [`htrans`](../g-h/htrans.md)
<!-- END GENERATED -->

The inverse Hilbert transform (MATLAB name).

## Details

- `ihtrans(expr, x?, t?)` computes the inverse Hilbert transform: the transform with the other sign, because the transform applied twice gives `-f`; a constant part of the input is lost.

## Examples

### Basic Examples

```ts
ihtrans(htrans('sin(t)', 't', 'x'), 'x', 't'); // => 'sin(t)'
```

### See Also

`[htrans](../g-h/htrans.md)`, `[InverseHilbertTransform](InverseHilbertTransform.md)`, `[ifourier](ifourier.md)`
