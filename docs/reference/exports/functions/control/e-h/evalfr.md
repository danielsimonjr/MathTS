# evalfr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/model-data/frequency-data.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/model-data/frequency-data.ts)

**Surfaces:** functions export

**Usage**

```ts
evalfr(sys: EvaluableSystem, x: ControlComplexInput): ComplexPoint | ComplexPoint[][]
```

**See Also:** [`frd`](frd.md) · [`frdata`](frdata.md)
<!-- END GENERATED -->

Evaluate a transfer function at one complex point.

## Details

- Transport delays are included: `exp(-s tau)` in continuous time and `z^-tau` in discrete time.
- A single-input single-output model returns a complex value with `re` and `im`, and a multi-channel model returns a matrix of them.
- Accepts an LTI, delay or descriptor model.
- At `s = i` the transfer function `1 / (s + 1)` evaluates to `0.5 - 0.5 i`.

## Examples

### Basic Examples

```ts
evalfr(tf([1], [1, 1]), { re: 0, im: 1 }); // => {"re":0.5,"im":-0.5}
```

## See Also

[`frd`](frd.md), [`freqresp`](../e-h/freqresp.md), [`bode`](../a-c/bode.md).
