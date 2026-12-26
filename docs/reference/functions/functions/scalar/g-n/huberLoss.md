# huberLoss

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/scalar-losses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/scalar-losses.ts)

**Surfaces:** functions export

**Usage**

```ts
huberLoss(delta = HUBER_DELTA): ScalarLossDescriptor
```

**See Also:** [`dwdMarginLoss`](../a-f/dwdMarginLoss.md) · [`epsilonInsLoss`](../a-f/epsilonInsLoss.md) · [`expLoss`](../a-f/expLoss.md) · [`hingeLoss`](hingeLoss.md) · [`l1DistLoss`](l1DistLoss.md) · [`l1EpsilonInsLoss`](l1EpsilonInsLoss.md) · [`l1HingeLoss`](l1HingeLoss.md) · [`l2DistLoss`](l2DistLoss.md)
<!-- END GENERATED -->

Standard Huber loss as a `ScalarLossDescriptor` with configurable transition point `delta`.

## Details

- `L(r) = 0.5 * r²` for `|r| <= delta`, `delta * (|r| - 0.5 * delta)` otherwise, where `r = pred - obs`.
- Matches `LossFunctions.HuberLoss(delta)` (PySR / SymbolicRegression.jl 2.7.2). Default `delta = 1`; the same default is used by the fitter and the search ranker.
- The descriptor is `{ name: 'huber', kind: 'distance', differentiable: true, value, deriv }`. `value(pred, obs)` evaluates `L` and `deriv(pred, obs)` evaluates `∂L/∂pred`; each multiplies by an optional `weight` (default `1`).
- `delta` must be a finite number `> 0`; `0`, a negative value, `Infinity` or a non-number throws.
- Pass the descriptor as `options.loss` to `fitScalarParameters` or `searchScalars`; the string name `'huber'` or the specification object `{ name: 'huber', delta: 2 }` is equivalent.

## Examples

### Basic Examples

```ts
huberLoss().name; // => 'huber'
huberLoss().value(2, 0); // => 1.5
huberLoss().value(0.5, 0); // => 0.125
huberLoss(2).value(3, 0); // => 4
```

### Properties and Relations

```ts
huberLoss().deriv(1.5, 0); // => 1
huberLoss().deriv(0.5, 0); // => 0.5
```

### Applications

Compare equal increments in a residual on each side of the transition. Beyond the transition the penalty grows linearly.

```ts
const loss = huberLoss(1);
[0, 0.5, 1, 1.5, 2].map((r) => loss.value(r, 0)); // => [0, 0.125, 0.5, 1, 1.5]
```

## See Also

[`l2DistLoss`](l2DistLoss.md), [`l1DistLoss`](l1DistLoss.md), and [`smoothedL1HingeLoss`](../p-s/smoothedL1HingeLoss.md) for the margin analogue.
