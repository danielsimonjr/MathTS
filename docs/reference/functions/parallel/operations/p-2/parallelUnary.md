# parallelUnary

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/operations/elementwise.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/operations/elementwise.ts)

**Surfaces:** package root

**Usage**

```ts
function parallelUnary(
  data: Float64Array,
  fn: 'abs' | 'sqrt' | 'exp' | 'log' | 'sin' | 'cos' | 'tan' | 'negate' | 'square',
  options?: ElementwiseOptions
): Promise<ParallelResult<Float64Array>>;
```

**See Also:** [`parallelAbs`](../p-1/parallelAbs.md) · [`parallelAdd`](../p-1/parallelAdd.md) · [`parallelCos`](../p-1/parallelCos.md) · [`parallelDivide`](../p-1/parallelDivide.md) · [`parallelElementwise`](../p-1/parallelElementwise.md) · [`parallelExp`](../p-1/parallelExp.md) · [`parallelLog`](../p-1/parallelLog.md) · [`parallelMultiply`](../p-1/parallelMultiply.md)
<!-- END GENERATED -->

Applies one of nine named unary operations element-wise.

## Details

- `parallelUnary(data, fn, options?)` returns `Promise<ParallelResult<Float64Array>>` for `fn` in `'abs' | 'sqrt' | 'exp' | 'log' | 'sin' | 'cos' | 'tan' | 'negate' | 'square'`; the computation is that of the direct unary spelling of the same name ([`parallelAbs`](../p-1/parallelAbs.md), [`parallelSqrt`](parallelSqrt.md), ...).
- The named form routes through the pool's `unary` method, so the options and the dispatch behavior are the direct spellings'.
- `options` accepts `pool`, `forceParallel` and `forceSequential`.

## Examples

### Basic Examples

The doc-test does not await promises, so this page carries no `ts` example. In a caller that awaits:

```ts
// const r = await parallelUnary(Float64Array.from([1, 4]), 'sqrt');
// Array.from(r.result)
// expected: [1, 2]
```

## See Also

[`parallelElementwise`](../p-1/parallelElementwise.md) is the named binary form, and [`parallelAbs`](../p-1/parallelAbs.md) the direct unary spelling.
