# ztrans

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-sums/sequence-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-sums/sequence-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
ztrans(expr: string, n = 'n', z = 'z'): string
```

**See Also:** [`ExponentialGeneratingFunction`](../e/ExponentialGeneratingFunction.md) · [`FourierSequenceTransform`](../f-1/FourierSequenceTransform.md) · [`GeneratingFunction`](../g-h/GeneratingFunction.md) · [`InverseZTransform`](../i-1/InverseZTransform.md) · [`ZTransform`](ZTransform.md) · [`iztrans`](../i-2/iztrans.md)
<!-- END GENERATED -->

The one-sided z-transform (MATLAB name).

## Details

- `ztrans(f, n?, z?)` transforms sequences of polynomials times exponentials, and sines and cosines of the index, through the exact engine.

## Examples

### Basic Examples

```ts
ztrans('a^n', 'n', 'z'); // => 'z/(z - a)'
ztrans('n', 'n', 'z'); // => 'z/(z^2 - 2*z + 1)'
```

### See Also

`[iztrans](../i-2/iztrans.md)`, `[ZTransform](ZTransform.md)`, `[InverseZTransform](../i-1/InverseZTransform.md)`
