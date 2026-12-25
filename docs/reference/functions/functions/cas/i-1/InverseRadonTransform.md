# InverseRadonTransform

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/integral-transforms/radon-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/integral-transforms/radon-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
InverseRadonTransform(expr: string, from: readonly [string, string], to: readonly [string, string]): string
```

**See Also:** [`RadonTransform`](../r/RadonTransform.md)
<!-- END GENERATED -->

The inverse Radon transform.

## Details

- `InverseRadonTransform(F, from, to)` inverts the Radon transform: the variables are the line pair `[p, phi]` first, then the plane pair `[x, y]`.
- Throws NoClosedFormError when no rule applies.

## Examples

### Basic Examples

```ts
InverseRadonTransform(
  RadonTransform('exp(-x^2 - y^2)', ['x', 'y'], ['p', 'phi']),
  ['p', 'phi'],
  ['x', 'y']
); // => 'exp(-x^2 - y^2)'
```

## See Also

[`RadonTransform`](../r/RadonTransform.md), [`FourierTransform`](../f-2/FourierTransform.md), [`htrans`](../g-h/htrans.md).
