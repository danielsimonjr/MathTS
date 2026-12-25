# readScaleExpression

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/exact-scale.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/exact-scale.ts)

**Surfaces:** package root

**Usage**

```ts
readScaleExpression(text: string, resolve?: (name: string) => ExactScale | undefined): ExactScale
```

**See Also:** [`addExactScales`](../a-f/addExactScales.md) · [`binaryExactScale`](../a-f/binaryExactScale.md) · [`clearExactScaleNumberCache`](../a-f/clearExactScaleNumberCache.md) · [`decimalExactScale`](../a-f/decimalExactScale.md) · [`divideExactScales`](../a-f/divideExactScales.md) · [`exactScaleNumberCacheSize`](../a-f/exactScaleNumberCacheSize.md) · [`exactScaleOf`](../a-f/exactScaleOf.md) · [`exactScaleToNumber`](../a-f/exactScaleToNumber.md)
<!-- END GENERATED -->

Read a scale expression: factors joined by `*`, one `/`, integer powers.

## Details

- The grammar is a product of factors, optionally followed by one `/` and the denominator’s product. A factor is a decimal literal, a registered irrational name, a named scale, or a parenthesized expression, with an optional integer power `^n`. Whitespace between tokens is ignored.
- Everything after the first `/` at one level is the denominator (the ISO 80000-1 single-solidus reading): `a/b*c` is `a/(b*c)`, and `a/(b*c)` says the same with explicit grouping.
- The `resolve` callback gives a name its scale; a decimal literal and a registered irrational (`pi`, `ln2`) never need it, and a name `resolve` does not know throws `RangeError`.

## Examples

### Basic Examples

```ts
formatExactScale(readScaleExpression('2*pi')); // => "2*pi"
formatExactScale(readScaleExpression('1/(2*pi)')); // => "1/2*pi^-1"
formatExactScale(readScaleExpression('3*inch', (name) => namedExactScale(name))); // => "381/5000"
```

## See Also

[`readUnitScale`](readUnitScale.md) calls this with the unit-table name resolver., [`namedExactScale`](../m-q/namedExactScale.md) is the resolver the unit table uses., [`formatExactScale`](../a-f/formatExactScale.md) prints a scale back in this grammar..
