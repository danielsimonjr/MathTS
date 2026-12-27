# failureDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/parametric-families/failure-tree.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/parametric-families/failure-tree.ts)

**Surfaces:** functions export

**Usage**

```ts
failureDist(structure: FailureGate | FailurePredicate, events: Readonly<Record<string, Distribution>>): Distribution
```

<!-- END GENERATED -->

Distribution of the time to failure of a system described by a fault tree.

## Details

- `structure` is a tree of gates (`and`, `or`, `atLeast`), or a monotone function of the failed events.
- `events` maps each event name to its continuous lifetime distribution.
- The probability is exact, by a binary decision diagram.

## Examples

### Basic Examples

```ts
failureDist(
  { or: ['pump', { and: ['valve1', 'valve2'] }] },
  { pump: exponentialDist(1), valve1: exponentialDist(2), valve2: exponentialDist(2) }
).cdf(0.5); // => 0.6358246783270392
```

## See Also

[`exponentialDist`](../e-f/exponentialDist.md), [`standbyDist`](../s/standbyDist.md), [`survivalDist`](../s/survivalDist.md), and [`hypoexponentialDist`](../h-j/hypoexponentialDist.md).
