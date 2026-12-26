# fibonacciCategory

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-fusion`](https://www.npmjs.com/package/@danielsimonjr/mathts-fusion)

**Source:** [`fusion/src/models.ts`](https://github.com/danielsimonjr/MathTS/blob/main/fusion/src/models.ts)

**Surfaces:** package root

**Usage**

```ts
fibonacciCategory(): ModularCategory
```

**See Also:** [`cyclicCategory`](cyclicCategory.md) · [`isingCategory`](isingCategory.md) · [`su2Category`](su2Category.md)
<!-- END GENERATED -->

Construct the even subcategory of SU(2) at level three.

## Details

The labels are the unit and τ. A cyclotomic basis keeps the F-symbols exact without requiring a square root of the golden ratio.

## Examples

### Basic Examples

```ts
fibonacciCategory().N[1][1]; // => [1, 1]
```

### Properties and Relations

The distinguished dimension is the positive root of the golden-ratio equation.

```ts
const d = fibonacciCategory().dimensions[1];
d.mul(d).equals(d.add(1n)); // => true
```
