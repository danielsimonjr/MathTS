# parallelElementwise

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/operations/elementwise.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/operations/elementwise.ts)

**Surfaces:** package root

**Optional dispatch:** worker pool (`elementwise`). Availability depends on the input and runtime policy.

**Usage**

```ts
function parallelElementwise(
  a: Float64Array,
  b: Float64Array,
  op: 'add' | 'subtract' | 'multiply' | 'divide',
  options?: ElementwiseOptions
): Promise<ParallelResult<Float64Array>>;
```

**See Also:** [`parallelAbs`](parallelAbs.md) · [`parallelAdd`](parallelAdd.md) · [`parallelCos`](parallelCos.md) · [`parallelDivide`](parallelDivide.md) · [`parallelExp`](parallelExp.md) · [`parallelLog`](parallelLog.md) · [`parallelMultiply`](parallelMultiply.md) · [`parallelNegate`](parallelNegate.md)
<!-- END GENERATED -->

Applies one of four named binary operations element-wise.

## Details

- `parallelElementwise(a, b, op, options?)` returns `Promise<ParallelResult<Float64Array>>` for `op` in `'add' | 'subtract' | 'multiply' | 'divide'`; the computation is that of [`parallelAdd`](parallelAdd.md), [`parallelSubtract`](../p-2/parallelSubtract.md), [`parallelMultiply`](parallelMultiply.md) or [`parallelDivide`](parallelDivide.md).
- The named form routes through the pool's `elementwise` method, so the options and the dispatch behavior are the pair-wise operations'.
- An `op` outside the four names has no kernel; the typed signature admits only those four, so a wrong name is a type error, not a runtime branch.
- `options` accepts `pool`, `forceParallel` and `forceSequential`.

## Examples

### Basic Examples

```ts
const c = await parallelElementwise(
  Float64Array.from([1, 2]),
  Float64Array.from([3, 4]),
  'multiply'
);
Array.from(c.result); // => [3, 8]
```

## See Also

[`parallelUnary`](../p-2/parallelUnary.md) is the named unary form, and [`parallelAdd`](parallelAdd.md) the direct binary spelling.
