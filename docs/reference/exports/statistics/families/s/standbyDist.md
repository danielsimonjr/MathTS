# standbyDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/composed-families/standby.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/composed-families/standby.ts)

**Surfaces:** functions export

**Usage**

```ts
standbyDist(first: Distribution, spares: readonly Distribution[], options?: StandbyOptions): Distribution
```

<!-- END GENERATED -->

Lifetime of a cold standby system: a component runs until it fails, then the next starts.

## Details

- `first` and each `spares` entry is a continuous lifetime law on non-negative numbers.
- `options.switch` is the probability the switch works (default 1), or the switch's lifetime law.

## Examples

### Basic Examples

```ts
standbyDist(exponentialDist(1), [exponentialDist(1)]).mean; // => 2
standbyDist(exponentialDist(1), [exponentialDist(1)]).variance; // => 2
```

## See Also

[`exponentialDist`](../e-f/exponentialDist.md), [`erlangDist`](../e-f/erlangDist.md), [`hypoexponentialDist`](../h-j/hypoexponentialDist.md), and [`survivalDist`](../s/survivalDist.md).
