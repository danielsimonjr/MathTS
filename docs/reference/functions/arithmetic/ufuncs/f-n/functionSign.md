# functionSign

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/ufuncs/bits-and-predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/ufuncs/bits-and-predicates.ts)

**Surfaces:** functions export

**Usage**

```ts
functionSign(f: (x: number) => number, domain?: [number, number], options?: FunctionAnalysisOptions): 1 | -1 | 0 | null
```

**See Also:** [`bitget`](../a-e/bitget.md) · [`bitset`](../a-e/bitset.md) · [`bitwiseCount`](../a-e/bitwiseCount.md) · [`boole`](../a-e/boole.md) · [`cantorStaircase`](../a-e/cantorStaircase.md) · [`functionInjective`](functionInjective.md) · [`heaviside`](heaviside.md) · [`numericalOrder`](numericalOrder.md)
<!-- END GENERATED -->

Numerically determine the constant sign of a real univariate function on an interval.

## Details

- `functionSign(f, [a, b])` samples `f` and returns `1` for strictly positive, `-1` for strictly negative, and `0` for identically zero.
- It returns `null` when the samples mix signs, include zero, or contain `NaN`.
- The default domain is `[-10, 10]`, with 257 samples and tolerance `0`.

## Examples

### Basic Examples

```ts
functionSign((x) => x * x + 1); // => 1
functionSign((x) => -(x * x) - 1); // => -1
```

### Scope

```ts
functionSign(() => 0); // => 0
functionSign((x) => x, [-1, 1]); // => null
```

### Properties and Relations

```ts
functionSign(() => NaN, [0, 1]); // => null
```

## See Also

[`functionInjective`](functionInjective.md), [`realSign`](../p-s/realSign.md), and [`sign`](../../arith-dispatch/m-s/sign.md).
