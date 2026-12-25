# d2c

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/model-data/discretization.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/model-data/discretization.ts)

**Surfaces:** functions export

**Usage**

```ts
d2c(sys: LtiModelInput, method: D2cMethod | D2cOptions = 'zoh'): LtiModel
```

**See Also:** [`c2d`](../a-c/c2d.md) · [`d2d`](d2d.md) · [`toContinuousTimeModel`](../t-z/toContinuousTimeModel.md)
<!-- END GENERATED -->

Convert a discrete-time model to continuous time.

## Details

- `'zoh'` (default), `'foh'` and `'impulse'` invert the exact conversions of [`c2d`](../a-c/c2d.md) through the matrix logarithm.
- A negative real pole becomes a complex pair, so the order grows by one for each such pole, and a pole at `z = 0` has no continuous equivalent.
- `'tustin'`, `'bilinear'`, `'prewarp'`, `'forward'` and `'backward'` invert their substitutions, and `'matched'` maps poles and zeros by `log(z)/Ts`.
- The model type is kept.

## Examples

### Basic Examples

```ts
d2c(c2d(ss([[-1]], [[1]], [[1]], [[0]]), 0.1)).A; // => [[-1.0000000000000004]]
```

## See Also

[`c2d`](../a-c/c2d.md), [`d2d`](../d/d2d.md), [`toContinuousTimeModel`](../t-z/toContinuousTimeModel.md).
