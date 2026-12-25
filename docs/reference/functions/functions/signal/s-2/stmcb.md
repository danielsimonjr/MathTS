# stmcb

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/linear-prediction/rational-fit.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/linear-prediction/rational-fit.ts)

**Surfaces:** functions export

**Usage**

```ts
stmcb(y: SignalInput, nb: number, na: number, opts?: StmcbOptions): RationalFilter
```

**See Also:** [`invfreqs`](../i-3/invfreqs.md) · [`invfreqz`](../i-3/invfreqz.md) · [`prony`](../p-2/prony.md)
<!-- END GENERATED -->

IIR filter for a time response by the Steiglitz–McBride iteration.

## Details

- `stmcb(y, nb, na, opts?)` prefilters the input and the output with `1/A` of the step before and solves the linear least-squares problem each step, so that a fixed point is close to the minimum of the output error.
- Without `input`, `y` is an impulse response; with `input` it is a system output, and both must have the same length.
- Options: `input`, `iterations` (1 to 10000, default 5) and `initial` (the starting denominator; default: the one of `prony`).
- A diverging iteration throws a `RangeError` and suggests a lower order or fewer iterations.

## Examples

### Basic Examples

```ts
const f = stmcb([1, 0.5, 0.25, 0.125], 0, 1);
f.a; // => [1, -0.5]
f.b; // => [1]
```

## See Also

[`prony`](../p-2/prony.md) is the starting fit and has no iteration, and [`invfreqz`](../i-3/invfreqz.md) fits a frequency response.
