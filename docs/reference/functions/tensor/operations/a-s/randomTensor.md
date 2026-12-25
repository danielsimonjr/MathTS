# randomTensor

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/operations/random.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/operations/random.ts)

**Surfaces:** package root

**Usage**

```ts
randomTensor(shape: ReadonlyArray<number>, opts?: RandomTensorOpts): Tensor
```

<!-- END GENERATED -->

Fill a new tensor with pseudo-random values of a chosen distribution.

## Details

- `tensor.randomTensor(shape, opts?)` fills a new `Tensor` of `shape` from the distribution `opts.distribution`: `'uniform'` (default) draws U(0, 1), `'normal'` draws N(0, 1) with Box–Muller, and `'orthogonal'` draws a uniform sample of the orthogonal group O(n) via QR of a Gaussian matrix, which needs a rank-2 shape.
- `opts.seed` reproduces the draw with the Mulberry32 PRNG; without a seed the values come from `Math.random()` and never repeat. The seeded path is not cryptographically secure.
- `opts.axisLabels` attaches named `Index` labels to the new tensor.

## Examples

### Basic Examples

```ts
const t = tensor.randomTensor([2, 2], { seed: 42 });
t.shape; // => [2, 2]
const values = Array.from(t.data);
values.length; // => 4
const again = tensor.randomTensor([2, 2], { seed: 42 });
Array.from(again.data); // => [0.6011037519201636, 0.44829055899754167, 0.8524657934904099, 0.6697340414393693]
```

## See Also

[`scatter`](scatter.md) writes known values into known positions, and the `'orthogonal'` distribution builds a random isometry for contraction tests.
