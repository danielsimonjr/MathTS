# prod

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/api-bindings/bindings.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/api-bindings/bindings.ts)

**Surfaces:** functions export · expression scope

**Usage** (registered argument types)

```text
prod(string)
prod(Array)
prod(Matrix)
prod(Array, number)
prod(Array, BigNumber)
prod(Matrix, number)
prod(Matrix, BigNumber)
prod(...any)
prod(Array, Object)
prod(Matrix, Object)
prod(Array, number, Object)
prod(Array, BigNumber, Object)
prod(Matrix, number, Object)
prod(Matrix, BigNumber, Object)
```

**See Also:** [`corr`](corr.md) · [`gamma`](gamma.md) · [`kldivergence`](kldivergence.md) · [`mad`](mad.md) · [`median`](median.md) · [`mode`](mode.md) · [`quantileSeq`](quantileSeq.md)
<!-- END GENERATED -->

Product of the entries of a sample, with axis options.

## Details

- `prod(a)` multiplies the entries of a flat sample or a matrix; options extend it with axis reductions, as the mathjs factory does.

## Examples

### Basic Examples

```ts
prod([1, 2, 3, 4]); // => 24
```

## See Also

`cumprod` accumulates it along an axis; [`factorial`](../../counting/b-s/factorial.md) is the 1..n case.
