# isPassive

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/frequency-analysis/extremal-gains.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/frequency-analysis/extremal-gains.ts)

**Surfaces:** functions export

**Usage**

```ts
isPassive(sys: LtiModelInput, nu = 0, rho = 0): boolean
```

**See Also:** [`getPassiveIndex`](../e-h/getPassiveIndex.md) · [`getPeakGain`](../e-h/getPeakGain.md) · [`spectralfact`](../s-1/spectralfact.md) · [`tzero`](../t-z/tzero.md)
<!-- END GENERATED -->

Test whether a square LTI model is passive.

## Details

- Without the levels the test asks for `G(jw) + G(jw)^H >= 0` at every frequency, for a stable model.
- `nu` and `rho` narrow the test to the sector `(G + G^H)/2 >= nu I + rho G^H G`.
- A first-order lag is passive and a first-order lead with a pole at `+1` is not.
- `nu` and `rho` must be finite numbers.

## Examples

### Basic Examples

```ts
isPassive(tf([1], [1, 1])); // => true
isPassive(tf([1], [1, -1])); // => false
```

## See Also

[`getPassiveIndex`](../e-h/getPassiveIndex.md), [`isStableSystem`](isStableSystem.md), [`h2Norm`](../e-h/h2Norm.md).
