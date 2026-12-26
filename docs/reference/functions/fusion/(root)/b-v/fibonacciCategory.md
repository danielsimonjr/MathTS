# fibonacciCategory

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-fusion`](https://github.com/danielsimonjr/MathTS/blob/main/fusion/README.md)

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

The labels at indices 0 and 1 are the unit and τ. Each vector `N[i][j]` lists their multiplicities in the product of labels i and j. In particular, τ times itself contains one copy of each label. A cyclotomic basis keeps the F-symbols exact without requiring a square root of the golden ratio.

## Examples

### Basic Examples

```ts
const category = fibonacciCategory();
category.N[0][1]; // => [0, 1]
category.N[1][1]; // => [1, 1]
```

### Properties and Relations

The distinguished dimension is the positive root of the golden-ratio equation.

```ts
const d = fibonacciCategory().dimensions[1];
d.mul(d).equals(d.add(1n)); // => true
```
