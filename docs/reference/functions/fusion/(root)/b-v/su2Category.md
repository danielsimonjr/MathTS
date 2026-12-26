# su2Category

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-fusion`](https://www.npmjs.com/package/@danielsimonjr/mathts-fusion)

**Source:** [`fusion/src/models.ts`](https://github.com/danielsimonjr/MathTS/blob/main/fusion/src/models.ts)

**Surfaces:** package root

**Usage**

```ts
su2Category(level: number): ModularCategory
```

**See Also:** [`cyclicCategory`](cyclicCategory.md) · [`fibonacciCategory`](fibonacciCategory.md) · [`isingCategory`](isingCategory.md)
<!-- END GENERATED -->

Construct the SU(2) category at a positive level up to eight.

## Details

The labels are twice the spin. The normalized S matrix uses the sine formula with denominator level plus two. The associator is evaluated by a truncated quantum Racah sum.

## Examples

### Basic Examples

```ts
su2Category(3).N[2][2]; // => [1, 0, 1, 0]
```

### Properties and Relations

SU(2) at level two shares the Ising fusion rules. Their σ twists differ.

```ts
su2Category(2).T[1].equals(isingCategory().T[1]); // => false
```
