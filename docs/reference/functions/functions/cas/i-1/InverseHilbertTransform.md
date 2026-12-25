# InverseHilbertTransform

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/integral-transforms/hilbert-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/integral-transforms/hilbert-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
InverseHilbertTransform(expr: string, x: string, t: string): string
```

**See Also:** [`htrans`](../g-h/htrans.md) · [`ihtrans`](ihtrans.md)
<!-- END GENERATED -->

The inverse Hilbert transform.

## Details

- `InverseHilbertTransform(expr, x, t)` computes the inverse Hilbert transform; it is the transform with the other sign, because the transform applied twice gives `-f`, and a constant part of the input is lost.
- It is the same function as `ihtrans`, with required variables.

## Examples

### Basic Examples

```ts
InverseHilbertTransform(htrans('sin(t)', 't', 'x'), 'x', 't'); // => 'sin(t)'
```

## See Also

[`htrans`](../g-h/htrans.md), [`ihtrans`](ihtrans.md), [`FourierTransform`](../f-2/FourierTransform.md).
