# TranslationTransform

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/transforms/affine-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/transforms/affine-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
TranslationTransform(vector: readonly number[]): GeometricTransform
```

**See Also:** [`AffineTransform`](../a-p/AffineTransform.md) · [`ScalingTransform`](ScalingTransform.md)
<!-- END GENERATED -->

Constructs the translation `x -> x + v`.

## Details

- `TranslationTransform(vector)` is the identity matrix with the displacement `vector` as translation; the returned object carries `kind: 'translation'` and the shared `GeometricTransform` methods.
- The determinant is always `1` and `inverse()` negates the displacement.
- The vector must be non-empty, finite and match the dimension of anything it is composed with.

## Examples

### Basic Examples

```ts
const t = TranslationTransform([1, 2, 3]);
t.apply([0, 0, 0]); // => [1, 2, 3]
```

### Scope

```ts
const t = TranslationTransform([1, 2, 3]);
t.compose(t).apply([0, 0, 0]); // => [2, 4, 6]
t.inverse().apply([1, 2, 3]); // => [0, 0, 0]
t.determinant(); // => 1
```

Composing a translation with itself doubles the displacement; the inverse undoes it.

## See Also

[`AffineTransform`](../a-p/AffineTransform.md) holds the general form this specializes; [`ScalingTransform`](ScalingTransform.md) composes with it.
