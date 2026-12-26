# functionInjective

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/ufuncs/bits-and-predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/ufuncs/bits-and-predicates.ts)

**Surfaces:** functions export

**Usage**

```ts
functionInjective(f: (x: number) => number, domain?: [number, number], options?: FunctionAnalysisOptions): boolean
```

**See Also:** [`bitget`](../a-e/bitget.md) · [`bitset`](../a-e/bitset.md) · [`bitwiseCount`](../a-e/bitwiseCount.md) · [`boole`](../a-e/boole.md) · [`cantorStaircase`](../a-e/cantorStaircase.md) · [`functionSign`](functionSign.md) · [`heaviside`](heaviside.md) · [`numericalOrder`](numericalOrder.md)
<!-- END GENERATED -->

Numerically test whether a real univariate function is one-to-one on an interval.

## Details

- `functionInjective(f, [a, b])` samples `f` and checks strict monotonicity or output collisions.
- The default domain is `[-10, 10]`, with 257 samples and tolerance `1e-12`.
- The result is heuristic: it reports whether `f` appears injective on the sampled grid.

## Examples

### Basic Examples

```ts
functionInjective((x) => x ** 3); // => true
functionInjective((x) => x * x, [-2, 2]); // => false
```

### Scope

```ts
functionInjective((x) => Math.sin(x), [0, Math.PI]); // => false
```

### Properties and Relations

```ts
functionInjective((x) => -2 * x + 1, [-5, 5]); // => true
```

## See Also

[`functionSign`](functionSign.md), [`numericalOrder`](numericalOrder.md), and `monotonic`.
