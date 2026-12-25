# delayss

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/model-data/delays.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/model-data/delays.ts)

**Surfaces:** functions export

**Usage**

```ts
delayss(A: ControlMatrixInput, B: ControlMatrixInput, C: ControlMatrixInput, D: ControlMatrixInput | null, terms: readonly DelayTerm[], dt?: number): DelayStateSpaceModel
delayss(sys: LtiModelInput): DelayStateSpaceModel
delayss(A: ControlMatrixInput | LtiModelInput, B?: ControlMatrixInput, C?: ControlMatrixInput, D: ControlMatrixInput | null = null, terms: readonly DelayTerm[] = [], dt = 0): DelayStateSpaceModel
```

**See Also:** [`absorbDelay`](../a-c/absorbDelay.md) · [`pade`](../p-r/pade.md) · [`smithDelayCompensator`](../s-1/smithDelayCompensator.md) · [`systemsModelDelay`](../s-1/systemsModelDelay.md) · [`systemsModelDelayApproximate`](../s-1/systemsModelDelayApproximate.md) · [`thiran`](../t-z/thiran.md) · [`totaldelay`](../t-z/totaldelay.md)
<!-- END GENERATED -->

Create a state-space model with delayed terms.

## Details

- `delayss(sys)` writes an LTI model with input, output or I/O delays in this form.
- The matrix form takes `(A, B, C, D, terms, dt)`, where each term is `{ delay, a, b, c, d }` and an omitted matrix is zero.
- `dt` is `0` for continuous time, where a delay counts seconds, or a sample time, where it counts samples.
- Use it in front of [`feedback`](../e-h/feedback.md), [`parallel`](../p-r/parallel.md) or [`connect`](../a-c/connect.md) when the result has internal delays.

## Examples

### Basic Examples

```ts
const sys = delayss([[0]], [[1]], [[1]], [[0]], [{ delay: 1, a: [[-1]] }]);
sys.dcgain(); // => [[1]]
```

## See Also

[`systemsModelDelay`](../s-1/systemsModelDelay.md), [`absorbDelay`](../a-c/absorbDelay.md), [`pade`](../p-r/pade.md).
