# InverseZTransform

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-sums/sequence-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-sums/sequence-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
InverseZTransform(expr: string, z: string, n: string): string
```

**See Also:** [`ExponentialGeneratingFunction`](../e/ExponentialGeneratingFunction.md) · [`FourierSequenceTransform`](../f-1/FourierSequenceTransform.md) · [`GeneratingFunction`](../g-h/GeneratingFunction.md) · [`ZTransform`](../t-z/ZTransform.md) · [`iztrans`](../i-2/iztrans.md) · [`ztrans`](../t-z/ztrans.md)
<!-- END GENERATED -->

The sequence behind a z-transform.

## Details

- `InverseZTransform(F, z, n)` returns the right-sided sequence of the rational function of `z`, expanded about the pole ring.
- Throws NoClosedFormError when no rule applies.

## Examples

### Basic Examples

```ts
InverseZTransform('z/(z - 1/2)', 'z', 'n'); // => '1/2^n'
```

## See Also

[`ZTransform`](../t-z/ZTransform.md), [`BilateralZTransform`](../b/BilateralZTransform.md), [`GeneratingFunction`](../g-h/GeneratingFunction.md).
