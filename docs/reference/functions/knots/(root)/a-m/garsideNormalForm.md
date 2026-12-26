# garsideNormalForm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-knots`](https://github.com/danielsimonjr/MathTS/blob/main/knots/README.md)

**Source:** [`knots/src/braids.ts`](https://github.com/danielsimonjr/MathTS/blob/main/knots/src/braids.ts)

**Surfaces:** package root

**Usage**

```ts
garsideNormalForm(strands: number, word: readonly number[]): GarsideForm
```

**See Also:** [`braidEqual`](braidEqual.md) · [`reducedBurau`](../p-w/reducedBurau.md)
<!-- END GENERATED -->

Compute the classical left normal form of a braid.

## Details

The power counts positive or negative half twists. Each remaining factor is a permutation braid, listed by reading its top labels from left to right at the bottom. Adjacent factors are left-weighted. The limit is 32 strands and 512 letters.

## Examples

### Basic Examples

```ts
garsideNormalForm(3, [1, 2, 1]); // => { power: 1, factors: [] }
garsideNormalForm(3, [-1]); // => { power: -1, factors: [[2, 3, 1]] }
```

### Properties and Relations

On two strands the half twist generates the whole braid group.

```ts
garsideNormalForm(2, [1, -1, -1, -1]); // => { power: -2, factors: [] }
```
