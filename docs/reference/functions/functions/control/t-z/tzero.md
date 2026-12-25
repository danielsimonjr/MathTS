# tzero

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/frequency-analysis/extremal-gains.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/frequency-analysis/extremal-gains.ts)

**Surfaces:** functions export

**Usage**

```ts
tzero(sysOrA: LtiModelInput | DescriptorStateSpaceModel | ControlMatrixInput, B?: ControlMatrixInput, C?: ControlMatrixInput, D?: ControlMatrixInput, E?: ControlMatrixInput): TransmissionZerosResult
```

**See Also:** [`getPassiveIndex`](../e-h/getPassiveIndex.md) · [`getPeakGain`](../e-h/getPeakGain.md) · [`isPassive`](../i-k/isPassive.md) · [`spectralfact`](../s-1/spectralfact.md)
<!-- END GENERATED -->

Finite invariant zeros and the normal rank of a model.

## Details

- Handles multi-input multi-output, non-square and descriptor models through the Emami-Naeini/Van Dooren reduction of the system pencil.
- Returns `{ z, nrank }`: the finite zeros and the normal rank.
- For a minimal realization the invariant zeros are the transmission zeros.
- Accepts a model, or the matrices `A`, `B`, `C`, `D` and an optional `E`.

## Examples

### Basic Examples

```ts
const r = tzero(tf([1, 3], [1, 3, 2]));
r.z; // => [{"re":-3,"im":0}]
r.nrank; // => 1
```

## See Also

[`zero`](zero.md), [`pole`](../p-r/pole.md), [`spectralfact`](../s-1/spectralfact.md).
