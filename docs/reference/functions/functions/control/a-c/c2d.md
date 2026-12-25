# c2d

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/model-data/discretization.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/model-data/discretization.ts)

**Surfaces:** functions export

**Usage**

```ts
c2d(sys: LtiModelInput, Ts: number, method: C2dMethod | C2dOptions = 'zoh'): LtiModel
```

**See Also:** [`d2c`](../d/d2c.md) · [`d2d`](../d/d2d.md) · [`toContinuousTimeModel`](../t-z/toContinuousTimeModel.md)
<!-- END GENERATED -->

Convert a continuous-time model to discrete time.

## Details

- `'zoh'` (default) and `'foh'` are exact for piecewise-constant and piecewise-linear inputs.
- `'tustin'`, `'bilinear'` and `'prewarp'` substitute `s = beta (z - 1)/(z + 1)`, and `'matched'` maps poles and zeros by `exp(s Ts)` and matches the DC gain.
- `'impulse'`, `'forward'` and `'backward'` are the remaining methods.
- The model type is kept, and a delay that is a whole multiple of `Ts` becomes a sample delay.

## Examples

### Basic Examples

```ts
const d = c2d(tf([1], [1, 1]), 0.1);
d.den; // => [1,-0.9048374180359595]
d.dt; // => 0.1
```

## See Also

[`d2c`](../d/d2c.md), [`d2d`](../d/d2d.md), [`filt`](../e-h/filt.md), [`toContinuousTimeModel`](../t-z/toContinuousTimeModel.md).
