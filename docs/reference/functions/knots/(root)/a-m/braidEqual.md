# braidEqual

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-knots`](https://github.com/danielsimonjr/MathTS/blob/main/knots/README.md)

**Source:** [`knots/src/braids.ts`](https://github.com/danielsimonjr/MathTS/blob/main/knots/src/braids.ts)

**Surfaces:** package root

**Usage**

```ts
braidEqual(strands: number, left: readonly number[], right: readonly number[]): boolean
```

**See Also:** [`garsideNormalForm`](garsideNormalForm.md) · [`reducedBurau`](../p-w/reducedBurau.md)
<!-- END GENERATED -->

Decide equality of two words in the same braid group.

## Details

The comparison uses classical Garside normal forms and throws if their computation exceeds the work budget. Generators are numbered from 1 through `strands - 1`. A negative index denotes the inverse crossing. Two unequal braids can still have equivalent closures.

## Examples

### Basic Examples

```ts
braidEqual(3, [1, 2, 1], [2, 1, 2]); // => true
braidEqual(3, [1, 1], []); // => false
braidEqual(3, [1, -1], []); // => true
```

### Properties and Relations

Generators on disjoint pairs of strands commute.

```ts
braidEqual(4, [1, 3], [3, 1]); // => true
```
