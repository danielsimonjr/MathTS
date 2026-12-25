# toContinuousTimeModel

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/model-data/discretization.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/model-data/discretization.ts)

**Surfaces:** functions export

**Usage**

```ts
toContinuousTimeModel(sys: LtiModelInput, method: D2cMethod | D2cOptions = 'tustin'): LtiModel
```

**See Also:** [`c2d`](../a-c/c2d.md) · [`d2c`](../d/d2c.md) · [`d2d`](../d/d2d.md)
<!-- END GENERATED -->

Convert a discrete-time model to continuous time, with the bilinear transform by default.

## Details

- Uses the same conversions as [`d2c`](../d/d2c.md), but the default method is `'tustin'` rather than `'zoh'`.
- `method` is a name, or `{ method, prewarpFrequency }`.
- The model type is kept.
- The bilinear transform of `[1, 1]` over `[21, -19]` at a sample time of `0.1` is `1 / (s + 1)`.

## Examples

### Basic Examples

```ts
toContinuousTimeModel(tf([1, 1], [21, -19], 0.1)).num; // => [1]
```

## See Also

[`d2c`](../d/d2c.md), [`c2d`](../a-c/c2d.md), [`d2d`](../d/d2d.md).
