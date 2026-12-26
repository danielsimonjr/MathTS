# isingCategory

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-fusion`](https://github.com/danielsimonjr/MathTS/blob/main/fusion/README.md)

**Source:** [`fusion/src/models.ts`](https://github.com/danielsimonjr/MathTS/blob/main/fusion/src/models.ts)

**Surfaces:** package root

**Usage**

```ts
isingCategory(): ModularCategory
```

**See Also:** [`cyclicCategory`](cyclicCategory.md) · [`fibonacciCategory`](fibonacciCategory.md) · [`su2Category`](su2Category.md)
<!-- END GENERATED -->

Construct the Ising category with σ twist exp(πi/8).

## Details

In order, the labels denote the unit, σ and ψ. F changes the parenthesization of three objects. R exchanges two objects in the indicated output channel.

## Examples

### Basic Examples

```ts
isingCategory().N[1][1]; // => [1, 0, 1]
```

### Properties and Relations

The square of the σ dimension equals the sum of the dimensions of the unit and ψ.

```ts
const d = isingCategory().dimensions[1];
d.mul(d).equals(2n); // => true
```
