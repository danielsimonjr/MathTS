# cyclicCategory

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-fusion`](https://github.com/danielsimonjr/MathTS/blob/main/fusion/README.md)

**Source:** [`fusion/src/models.ts`](https://github.com/danielsimonjr/MathTS/blob/main/fusion/src/models.ts)

**Surfaces:** package root

**Usage**

```ts
cyclicCategory(n: number, m?: number): ModularCategory
```

**See Also:** [`fibonacciCategory`](fibonacciCategory.md) · [`isingCategory`](isingCategory.md) · [`su2Category`](su2Category.md)
<!-- END GENERATED -->

Construct a pointed modular category on a cyclic group of order one through eight.

## Details

The quadratic form is exp(πi m a²/n). Require mn even and m coprime to n. The default parameter m is one for even n and two for odd n.

## Examples

### Basic Examples

```ts
cyclicCategory(3).N[1][2]; // => [1, 0, 0]
```

### Properties and Relations

For the order-two semion model, the nontrivial twist squares to minus one.

```ts
const t = cyclicCategory(2).T[1];
t.mul(t).equals(-1n); // => true
```
