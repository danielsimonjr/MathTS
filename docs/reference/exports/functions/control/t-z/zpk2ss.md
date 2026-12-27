# zpk2ss

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/conversions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/conversions.ts)

**Surfaces:** functions export

**Usage**

```ts
zpk2ss(z: readonly ControlComplexInput[], p: readonly ControlComplexInput[], k: number): NormalizedStateSpace
```

**See Also:** [`abcdNormalize`](../a-c/abcdNormalize.md) · [`abcd_normalize`](../a-c/abcd_normalize.md) · [`ss2zpk`](../s-1/ss2zpk.md)
<!-- END GENERATED -->

Convert zeros, poles and gain to controllable canonical state space, as `scipy.signal.zpk2ss` does.

## Details

- Builds the controllable canonical realization from the polynomial whose roots are the zeros and the poles.
- A transfer function that is not proper, where there are more zeros than poles, throws `RangeError`.
- Complex roots that do not appear in conjugate pairs throw `RangeError`.
- The gain becomes the leading coefficient of the numerator.

## Examples

### Basic Examples

```ts
const r = zpk2ss([-1], [-2, -3], 4);
r.A; // => [[-5,-6],[1,0]]
r.C; // => [[4,4]]
```

## See Also

[`ss2zpk`](../s-1/ss2zpk.md), [`zpk`](zpk.md), [`ss`](../s-1/ss.md).
