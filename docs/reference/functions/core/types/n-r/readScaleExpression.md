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

Parse a scale expression exactly.

## Details

- `readScaleExpression(text, resolve?)` parses a product-of-factors expression — decimal literals, `pi`, `ln2`, named scales, parentheses and integer powers `^n`, joined by `*` and one single solidus `/` — into an exact scale.
- Under the ISO 80000-1 single-solidus reading everything after the first `/` at one level is the denominator: `'lbf/inch^2'` divides by `inch²`.
- Names resolve through `resolve`; the default resolver accepts none, so an unknown name throws — `readUnitScale` supplies the `NAMED_SCALES` resolver.
- Whitespace between tokens is ignored, and an unparseable expression throws a `RangeError` naming the text.

## Options

- None.

## Examples

### Basic Examples

```ts
formatExactScale(readScaleExpression('22/7')); // => '22/7'
```

### With a Resolver

```ts
formatExactScale(readScaleExpression('lbf/inch^2', (name) => namedExactScale(name))); // => '8896443230521/1290320000'
```

## See Also

[`readUnitScale`](readUnitScale.md) is the form with the `NAMED_SCALES` resolver, and [`decimalExactScale`](../a-f/decimalExactScale.md) parses a single literal.
