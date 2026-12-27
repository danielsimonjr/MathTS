# getPeakGain

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/frequency-analysis/extremal-gains.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/frequency-analysis/extremal-gains.ts)

**Surfaces:** functions export

**Usage**

```ts
getPeakGain(sys: LtiModelInput, tol = 1e-9, fband?: readonly [number, number]): PeakGainResult
```

**See Also:** [`getPassiveIndex`](getPassiveIndex.md) · [`isPassive`](../i-k/isPassive.md) · [`spectralfact`](../s-1/spectralfact.md) · [`tzero`](../t-z/tzero.md)
<!-- END GENERATED -->

Peak gain of the frequency response, over all frequencies or over a band.

## Details

- The value is the largest singular value of `G(jw)`, found by level sets of the Hamiltonian matrix.
- Unlike the H-infinity norm, an unstable model still gives a finite value; a pole on the stability boundary inside the band gives `Infinity`.
- `tol` is the relative accuracy and defaults to `1e-9`, and `fband` is `[fmin, fmax]` in rad/s.
- Returns `{ gpeak, fpeak }`.

## Examples

### Basic Examples

```ts
Math.round(getPeakGain(tf([1], [1, 0.2, 1])).gpeak * 1e4) / 1e4; // => 5.0252
```

## See Also

[`hinfNorm`](hinfNorm.md), [`getPassiveIndex`](getPassiveIndex.md), [`sigma`](../s-1/sigma.md).
