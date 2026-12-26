# HarmonicPolyLog

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/heun-lame/harmonic-polylog.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/heun-lame/harmonic-polylog.ts)

**Surfaces:** functions export

**Usage**

```ts
HarmonicPolyLog(letters: readonly number[], x: ScalarOrComplex, x0?: ScalarOrComplex): number | Complex
```

<!-- END GENERATED -->

Harmonic polylogarithm `H(a1, ..., an; x)`, the iterated integral.

## Details

- Kernels `f_0 = 1/t`, `f_1 = 1/(1-t)` and `f_-1 = 1/(1+t)` (Remiddi and Vermaseren 2000; Wolfram `HarmonicPolyLog`). All tails of the letter word are carried together: near 0 by series in `x` and `ln x`, then by Taylor steps where every kernel is a geometric series.

## Examples

### Basic Examples

```ts
HarmonicPolyLog([0, 1], 0.5); // => 0.5822405264650125
```

### Properties and Relations

```ts
MultiplePolyLog([1], [0.5]); // => 0.6931471805599453
```

## See Also

[`MultiplePolyLog`](../m-1/MultiplePolyLog.md), [`GeneralizedPolyLog`](../f-g/GeneralizedPolyLog.md).
