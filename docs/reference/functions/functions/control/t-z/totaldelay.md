# totaldelay

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/model-data/delays.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/model-data/delays.ts)

**Surfaces:** functions export

**Usage**

```ts
totaldelay(sys: LtiModelInput): number[][]
```

**See Also:** [`absorbDelay`](../a-c/absorbDelay.md) · [`delayss`](../d/delayss.md) · [`pade`](../p-r/pade.md) · [`smithDelayCompensator`](../s-1/smithDelayCompensator.md) · [`systemsModelDelay`](../s-1/systemsModelDelay.md) · [`systemsModelDelayApproximate`](../s-1/systemsModelDelayApproximate.md) · [`thiran`](thiran.md)
<!-- END GENERATED -->

Total delay from every input to every output.

## Details

- Sums the input, output and I/O delays, in seconds for continuous time and in samples for discrete time.
- Returns a matrix with one row per output and one column per input.
- An input delay of two and an output delay of three give a total of five.
- [`absorbDelay`](../a-c/absorbDelay.md) removes the delays of a discrete-time model.

## Examples

### Basic Examples

```ts
totaldelay(tf([1], [1, 1], { inputDelay: [2], outputDelay: [3] })); // => [[5]]
```

## See Also

[`absorbDelay`](../a-c/absorbDelay.md), [`systemsModelDelay`](../s-1/systemsModelDelay.md), [`delayss`](../d/delayss.md).
