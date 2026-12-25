# InverseHankelTransform

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/integral-transforms/hankel-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/integral-transforms/hankel-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
InverseHankelTransform(expr: string, s: string, r: string, options?: HankelTransformOptions): string
```

**See Also:** [`HankelTransform`](../g-h/HankelTransform.md)
<!-- END GENERATED -->

The inverse Hankel transform.

## Details

- `InverseHankelTransform(expr, s, r, options?)` computes the inverse Hankel transform; a fixed order transforms into itself, so the rules are those of `HankelTransform`.
- `options.order` sets the Bessel order (default 0).
- Throws NoClosedFormError when no rule applies or the integral diverges.

## Examples

### Basic Examples

```ts
InverseHankelTransform('1/(s^2 + 1)^(3/2)', 's', 'r'); // => 'exp(-r)'
```

## See Also

[`HankelTransform`](../g-h/HankelTransform.md), [`FourierTransform`](../f-2/FourierTransform.md), [`MellinTransform`](../m/MellinTransform.md).
