# findgroups

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/group-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/group-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
findgroups(...groupVars: readonly (readonly unknown[] | Float64Array)[]): number[]
```

**See Also:** [`accumarray`](../a-c/accumarray.md) · [`discretize`](discretize.md) · [`groupcounts`](groupcounts.md) · [`groupfilter`](groupfilter.md) · [`groupsummary`](groupsummary.md) · [`grouptransform`](grouptransform.md) · [`normalize`](../m-o/normalize.md) · [`splitapply`](../s/splitapply.md)
<!-- END GENERATED -->

Assign 1-based sorted group numbers to observations from one or more grouping variables (`findgroups` parity).

## Details

- Unique non-missing keys sort ascending and number `1..K`; observations with any missing value (`NaN`, `""`, `null`, `undefined`) get `NaN`.
- Pass one or more equal-length grouping arrays; keys of a multi-variable grouping are tuples.

## Examples

### Basic Examples

```ts
findgroups(['a', 'b', 'a', 'b']); // => [1, 2, 1, 2]
```

## See Also

[`splitapply`](../s/splitapply.md) applies a function per group number.
