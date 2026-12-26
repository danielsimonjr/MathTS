# capability

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/quality-control/process-capability.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/quality-control/process-capability.ts)

**Surfaces:** functions export

**Usage**

```ts
capability(data: readonly number[] | Float64Array | readonly (readonly number[])[], specs: readonly [number | null, number | null], opts?: CapabilityOptions): CapabilityResult
```

**See Also:** [`controlrules`](controlrules.md) · [`gagerr`](gagerr.md)
<!-- END GENERATED -->

Process capability, performance and defect probabilities against specification limits.

## Details

- `capability(data, specs, opts?)` computes `Cp`, `Cpl`, `Cpu`, `Cpk`, `Cpm`, the performance indices `Pp`, `Ppl`, `Ppu`, `Ppk` and the estimated defect probabilities `P`, `Pl`, `Pu`; `specs` is `[LSL, USL]` with `null` for a missing bound, and the data may be a subgroup matrix (each row one subgroup).
- `target` sets the nominal value for `Cpm`. The process mean `mu` still comes from the data. `withinStd` supplies the spread for `Cp` and `Cpk`, while `Pp` and `Ppk` use the overall spread.

## Examples

### Basic Examples

```ts
capability([9.9, 10.1, 10.0, 10.2, 9.8], [9.5, 10.5]).Cp; // => 1.0540925533894636
```

### Applications

Compare potential capability with the effect of an off-center process. The mean is closer to the lower limit, so its distance to that limit determines `Cpk`.

```ts
const result = capability([9, 10, 11], [5, 17], { withinStd: 2 });
result.mu; // => 10
result.Cp; // => 1
result.Cpk; // => 0.8333333333333334
```

## See Also

[`controlrules`](controlrules.md) watches the chart of the same process.
