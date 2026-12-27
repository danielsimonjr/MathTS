# getPassiveIndex

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/frequency-analysis/extremal-gains.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/frequency-analysis/extremal-gains.ts)

**Surfaces:** functions export

**Usage**

```ts
getPassiveIndex(sys: LtiModelInput, type: PassivityIndexType = 'relative'): PassivityIndexResult
```

**See Also:** [`getPeakGain`](getPeakGain.md) · [`isPassive`](../i-k/isPassive.md) · [`spectralfact`](../s-1/spectralfact.md) · [`tzero`](../t-z/tzero.md)
<!-- END GENERATED -->

Passivity index of a square LTI model.

## Details

- `'relative'` (default) is the peak gain of `(I - G)(I + G)^-1`, and the system is passive when it is at most `1`; it is `Infinity` when `I + G` is not minimum phase.
- `'input'` is the largest `nu` with `(G + G^H)/2 >= nu I`, and `'output'` the largest `rho` with `(G + G^H)/2 >= rho G^H G`; `'io'` uses `tau (I + G^H G)`.
- A negative index means a shortage of passivity.
- The last three are `-Infinity` for an unstable model.
- Returns `{ index, frequency }`.

## Examples

### Basic Examples

```ts
Math.round(getPassiveIndex(tf([1], [1, 1]), 'output').index * 1e6) / 1e6; // => 1
```

## See Also

[`isPassive`](../i-k/isPassive.md), [`getPeakGain`](getPeakGain.md), [`hinfNorm`](hinfNorm.md).
