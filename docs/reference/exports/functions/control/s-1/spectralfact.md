# spectralfact

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/frequency-analysis/extremal-gains.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/frequency-analysis/extremal-gains.ts)

**Surfaces:** functions export

**Usage**

```ts
spectralfact(sys: LtiModelInput, R?: WeightMatrixInput): SpectralFactorResult
```

**See Also:** [`getPassiveIndex`](../e-h/getPassiveIndex.md) · [`getPeakGain`](../e-h/getPeakGain.md) · [`isPassive`](../i-k/isPassive.md) · [`tzero`](../t-z/tzero.md)
<!-- END GENERATED -->

Spectral factorization of a para-Hermitian system.

## Details

- `spectralfact(H)` factors `H = G~ S G`, where `H = H~` has no pole or zero on the stability boundary.
- `spectralfact(F, R)` factors `F~ R F` for a stable `F`.
- The factor `G` is stable and minimum phase with `G(infinity) = I`.
- Returns `{ G, S }`; for `H = (4 - s^2)/(1 - s^2)` the stable minimum-phase factor is `(s + 2)/(s + 1)`, and `S` is the scalar gain `1`.

## Examples

### Basic Examples

```ts
spectralfact(tf([-1, 0, 4], [-1, 0, 1])).S; // => [[1]]
```

## See Also

[`isPassive`](../i-k/isPassive.md), [`getPeakGain`](../e-h/getPeakGain.md), [`tzero`](../t-z/tzero.md).
