# randomComplex

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/random-generators/wolfram-random.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/random-generators/wolfram-random.ts)

**Surfaces:** functions export

**Usage**

```ts
randomComplex(range?: ComplexBound | readonly [ComplexBound, ComplexBound], size?: RandomSize, options?: RandomComplexOptions): Complex | NestedArray<Complex>
```

**See Also:** [`randomGeneratorState`](randomGeneratorState.md) · [`randomInstance`](randomInstance.md) · [`randomPermutation`](randomPermutation.md) · [`randomSeeding`](randomSeeding.md) · [`randomVariate`](randomVariate.md) · [`randomWord`](randomWord.md)
<!-- END GENERATED -->

Uniform pseudo-random complex numbers in a rectangle of the plane.

## Details

- `randomComplex()` draws in the unit square, `randomComplex(zMax)` in the rectangle to `zMax`, and `randomComplex([zMin, zMax])` in that rectangle; a `size` gives nested arrays and `options.rng` or `options.seed` the stream.

## Examples

### Basic Examples

```ts
randomSeeding(3);
randomComplex().type; // => 'Complex'
```

## See Also

[`randomVariate`](randomVariate.md) draws real variates; [`randomInstance`](randomInstance.md) constrains the draws.
