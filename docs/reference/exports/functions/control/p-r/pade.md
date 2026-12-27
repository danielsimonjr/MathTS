# pade

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/model-data/delays.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/model-data/delays.ts)

**Surfaces:** functions export

**Usage**

```ts
pade(T: number, N?: number): DelayApproximation
pade(sys: DelayStateSpaceModel, N?: number): StateSpaceModel
pade(sys: LtiModelInput, N?: number): LtiModel
pade(T: number | LtiModelInput | DelayStateSpaceModel, N = 1): DelayApproximation | LtiModel
```

**See Also:** [`absorbDelay`](../a-c/absorbDelay.md) · [`delayss`](../d/delayss.md) · [`smithDelayCompensator`](../s-1/smithDelayCompensator.md) · [`systemsModelDelay`](../s-1/systemsModelDelay.md) · [`systemsModelDelayApproximate`](../s-1/systemsModelDelayApproximate.md) · [`thiran`](../t-z/thiran.md) · [`totaldelay`](../t-z/totaldelay.md)
<!-- END GENERATED -->

Padé approximation of a time delay.

## Details

- `pade(T, N)` returns the `N`th-order all-pass approximation of `exp(-s T)` with a monic denominator, as `{ num, den, sys }`.
- `pade(sys, N)` replaces every delay of a continuous-time or delay model by such approximations.
- The order defaults to `1`, and the first-order approximation of `exp(-s)` is `(2 - s) / (s + 2)`.
- Orders above about ten give badly scaled coefficients.

## Examples

### Basic Examples

```ts
pade(1, 1).num; // => [-1,2]
pade(1, 1).den; // => [1,2]
```

## See Also

[`systemsModelDelayApproximate`](../s-1/systemsModelDelayApproximate.md), [`thiran`](../t-z/thiran.md), [`absorbDelay`](../a-c/absorbDelay.md).
