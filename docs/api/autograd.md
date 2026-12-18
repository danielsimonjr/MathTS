# @danielsimonjr/mathts-autograd API Reference

Automatic differentiation over `@danielsimonjr/mathts-tensor`'s `Tensor` —
**forward-mode** (dual numbers, `DualTensor`) and **reverse-mode** (tape-based,
`Tape` / `TapedTensor`) — plus a JAX-style `grad` / `valueAndGrad` /
`derivative` / `jacobian` convenience layer.

## Installation

```bash
npm install @danielsimonjr/mathts-autograd
```

## Overview

`DualTensor` takes its elementary-function primal/derivative pairs from core's
shared `DUAL_UNARY_RULES` table (`core/src/types/dual/dual-rules.ts`). `TapedTensor` does
not use that table: its elementary functions write their own adjoints in
`autograd/src/tape/taped-tensor.ts`.

> Functions passed to `forwardGrad` / `reverseGrad` / the JAX layer must be
> written using `Tensor` / `TapedTensor` methods (add/sub/mul/scale/...) — NOT
> the plain `@danielsimonjr/mathts-functions` ops, since only these are
> AD-instrumented.

```typescript
import { grad, valueAndGrad, derivative, jacobian } from '@danielsimonjr/mathts-autograd';
```

## Forward Mode

### DualTensor

A primal + tangent `Float64Array` pair of matching `shape`.

```typescript
import { DualTensor } from '@danielsimonjr/mathts-autograd';
```

#### Constructor

```typescript
new DualTensor(shape: number[], primal: Float64Array, tangent: Float64Array)
```

#### Static & Conversion

| Method            | Signature                              | Description                        |
| ----------------- | -------------------------------------- | ---------------------------------- |
| `fromTensor`      | `(t: Tensor) => DualTensor`            | Zero tangent                       |
| `unitAt`          | `(t: Tensor, i: number) => DualTensor` | Unit tangent at flat-index `i`     |
| `toPrimalTensor`  | `() => Tensor`                         | Extract the primal                 |
| `toTangentTensor` | `() => Tensor`                         | Extract the tangent                |
| `data` (getter)   | `Float64Array`                         | Returns primal (structural compat) |

#### Operations

| Method   | Signature                           | Description                                   |
| -------- | ----------------------------------- | --------------------------------------------- |
| `add`    | `(other: DualTensor) => DualTensor` | Addition                                      |
| `sub`    | `(other: DualTensor) => DualTensor` | Subtraction                                   |
| `mul`    | `(other: DualTensor) => DualTensor` | Product rule                                  |
| `scale`  | `(k: number) => DualTensor`         | Scalar multiply                               |
| `divide` | `(other: DualTensor) => DualTensor` | Quotient rule; `a.divide(a)` returns `(1, 0)` |

Elementary functions (each following the dual-number chain rule, ~24 ops):
`exp`, `log`, `sin`, `cos`, `tan`, `sqrt`, `square`, `reciprocal`, `abs`,
`pow(k)`, `sinh`, `cosh`, `tanh`, `asin`, `acos`, `atan`, `asinh`, `acosh`,
`atanh`, `log2`, `log10`, `log1p`, `expm1`, `cbrt`, `sign`, `atan2(other)`.

### forwardGrad

```typescript
forwardGrad(fn: (x: Tensor) => Tensor, x: Tensor): { value: Tensor; jacobian: Tensor }
```

Dense Jacobian via one `DualTensor` trace per input flat index.
Its shape is `[...value.shape, ...x.shape]`.

### forwardDiagonalGrad

```typescript
forwardDiagonalGrad(fn: (x: DualTensor) => DualTensor, x: Tensor): { value: Tensor; diagonal: Tensor }
```

One `DualTensor` trace yields the value and Jacobian diagonal of a same-shape
elementwise map such as `x => x.mul(x)`. Each output must depend only on the
input at its matching flat index. Both returned tensors have the input shape.
Use `forwardGrad` for maps that mix input indices.

## Reverse Mode

### Tape

The reverse-mode op-recording graph.

```typescript
import { Tape } from '@danielsimonjr/mathts-autograd';
```

| Method         | Signature                                                          | Description                         |
| -------------- | ------------------------------------------------------------------ | ----------------------------------- |
| `allocate`     | `(size: number) => {id, gradSlot}`                                 | Allocate a graph node               |
| `record`       | `(inputIds, outputSize, backward: BackwardFn) => {id, gradSlot}`   | Record an op + its backward closure |
| `backward`     | `(outputId, outputGrad, opts?: { retainGraph?: boolean }) => void` | Seed + replay in reverse            |
| `getInputGrad` | `(id) => Float64Array \| undefined`                                | Read an input's accumulated grad    |

### TapedTensor

A reverse-mode tensor node wrapping a `Tape`.

```typescript
import { TapedTensor } from '@danielsimonjr/mathts-autograd';
```

#### Constructor

```typescript
new TapedTensor(shape, primal, tape, id, axisLabels?)
```

#### Statics & Conversion

| Method              | Signature                                | Description                   |
| ------------------- | ---------------------------------------- | ----------------------------- |
| `fromTensorAsInput` | `(t: Tensor, tape: Tape) => TapedTensor` | Register a Tensor as an input |
| `toPrimalTensor`    | `() => Tensor`                           | Extract the primal            |

#### Operations

| Method      | Signature                                       | Description                                                    |
| ----------- | ----------------------------------------------- | -------------------------------------------------------------- |
| `add`       | `(other: TapedTensor \| number) => TapedTensor` | Addition (a scalar is broadcast)                               |
| `sub`       | `(other: TapedTensor) => TapedTensor`           | Subtraction                                                    |     |
| `mul`       | `(other: TapedTensor \| number) => TapedTensor` | Multiplication (a scalar is broadcast)                         |
| `divide`    | `(other: TapedTensor) => TapedTensor`           | Division                                                       |     |
| `scale`     | `(k: number) => TapedTensor`                    | Scalar multiply                                                |
| `contract`  | `(other: TapedTensor) => TapedTensor`           | Reverse-mode AD over `Tensor.contract` (named-index)           |
| `matmul`    | `(other: TapedTensor) => TapedTensor`           | Batched matmul adjoint (`dA = dY·Bᵀ`, `dB = Aᵀ·dY`)            |
| `tensordot` | `(other, axes) => TapedTensor`                  | General adjoint (Townsend 2016 / PyTorch `TensorDotBackward0`) |

Reductions: `sum`, `mean`, `prod`, `max`, `min(axis?, {keepDims?})`, and
`norm(opts?: {p?: 1 | 2 | 'fro' | 'inf', axis?, keepDims?})` (first-wins
tie-break for max/min/inf-norm gradient scatter).

Losses:

| Method               | Signature                                                           | Description                                                                                          |
| -------------------- | ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `crossEntropy`       | `(targets: number[], axis?) => TapedTensor`                         | Log-softmax and negative log-likelihood. This tensor holds logits. `targets` holds class indices.    |
| `binaryCrossEntropy` | `(targets: TapedTensor \| Float64Array \| number[]) => TapedTensor` | Binary cross-entropy with logits. This tensor holds logits, not probabilities. One loss per element. |

`binaryCrossEntropy` applies the sigmoid itself. Pass `log(p / (1 - p))` when you have
probabilities `p`. For logits `[0.8, 0.3]` and targets `[1, 0]`, the result is
`[0.3711, 0.8544]`; probabilities `[0.8, 0.3]` would give `[0.2231, 0.3567]`. The method
does not reduce, so call `.mean()` or `.sum()` for a scalar loss. It exists only as a
`TapedTensor` method; the package has no free function with this name.

Elementary functions (each with a documented adjoint, ~26 ops): `log`, `exp`,
`sin`, `cos`, `tan`, `sqrt`, `square`, `pow(k: number | TapedTensor)`,
`reciprocal`, `abs`, `sinh`, `cosh`, `tanh`, `asin`, `acos`, `atan`, `asinh`,
`acosh`, `atanh`, `log2`, `log10`, `log1p`, `expm1`, `cbrt`, `sign`,
`atan2(other)`.

Matrix-calculus adjoints:

| Method | Signature                                            | Description                                                                         |
| ------ | ---------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `svd`  | `() => {U, S, V}`                                    | Reverse-mode AD over full rank-2 SVD (degeneracy-masked subgradient, REL_TOL=1e-10) |
| `eig`  | `(opts: {symmetric: boolean}) => {eigvals, eigvecs}` | Reverse-mode AD over rank-2 eigendecomposition (symmetric or real-diagonalizable)   |

### reverseGrad

```typescript
reverseGrad(fn: (x: Tensor) => Tensor, x: Tensor, cotangent?: Tensor): { value; gradient }
```

Vector-Jacobian product (VJP); default cotangent is ones-like the value.

## JAX-Style Convenience Layer

Operates on `TapedTensor`-using functions over plain numeric input.

```typescript
import { grad, valueAndGrad, derivative, jacobian } from '@danielsimonjr/mathts-autograd';
```

| Function       | Signature                                             | Description                                        |
| -------------- | ----------------------------------------------------- | -------------------------------------------------- |
| `valueAndGrad` | `(fn: ScalarFn, x: NumericInput) => {value, grad}`    | `fn` must return a length-1 (scalar) `TapedTensor` |
| `grad`         | `(fn: ScalarFn) => (x: NumericInput) => Float64Array` | Gradient function                                  |
| `derivative`   | `(fn: ScalarFn, x0: number) => number`                | Scalar derivative                                  |
| `jacobian`     | `(fn: ScalarFn, x: NumericInput) => number[][]`       | Full Jacobian (one reverse pass per output row)    |

## Types

| Type           | Definition                                              |
| -------------- | ------------------------------------------------------- |
| `ScalarFn`     | `(x: TapedTensor) => TapedTensor`                       |
| `NumericInput` | `number \| readonly number[] \| Float64Array \| Tensor` |

## Example

```typescript
import { grad, valueAndGrad, jacobian } from '@danielsimonjr/mathts-autograd';

// f(x) = sum(x^2)  →  grad = 2x
const f = (x) => x.square().sum();

const g = grad(f);
console.log(Array.from(g([1, 2, 3]))); // [2, 4, 6]

const { value, grad: gradient } = valueAndGrad(f, [1, 2, 3]);
console.log(value); // 14

// Jacobian of a vector-valued function
const J = jacobian((x) => x.mul(x), [1, 2, 3]);
```
