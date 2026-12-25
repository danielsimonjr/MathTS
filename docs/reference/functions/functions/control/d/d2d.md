# d2d

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/model-data/discretization.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/model-data/discretization.ts)

**Surfaces:** functions export

**Usage**

```ts
d2d(sys: LtiModelInput, Ts: number, method: D2cMethod | D2cOptions = 'zoh'): LtiModel
```

**See Also:** [`c2d`](../a-c/c2d.md) · [`d2c`](d2c.md) · [`toContinuousTimeModel`](../t-z/toContinuousTimeModel.md)
<!-- END GENERATED -->

Resample a discrete-time model to a new sample time.

## Details

- `'zoh'` (default) resamples exactly: an integer ratio uses matrix powers and works for every model.
- A non-integer ratio goes through [`d2c`](d2c.md) and [`c2d`](../a-c/c2d.md), which add a state for each negative real pole.
- `'tustin'` and the other methods always go through continuous time.
- The result carries the new sample time.

## Examples

### Basic Examples

```ts
d2d(ss([[0.5]], [[1]], [[1]], [[0]], 0.1), 0.2).A; // => [[0.25]]
```

## See Also

[`c2d`](../a-c/c2d.md), [`d2c`](d2c.md), [`thiran`](../t-z/thiran.md).
