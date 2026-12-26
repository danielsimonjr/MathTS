# characterTable

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-algebra`](https://github.com/danielsimonjr/MathTS/blob/main/algebra/README.md)

**Source:** [`algebra/src/characters.ts`](https://github.com/danielsimonjr/MathTS/blob/main/algebra/src/characters.ts)

**Surfaces:** package root

**Usage**

```ts
characterTable(table: Table): ExactCharacterTable
```

<!-- END GENERATED -->

Compute the ordinary irreducible characters of a small finite group.

## Details

Use a Cayley multiplication table with identity zero and at most 24 elements. Values are exact cyclotomic numbers. Columns follow the listed conjugacy classes. The solver throws if the class multiplication search exceeds its budget.

## Examples

### Basic Examples

```ts
const t = characterTable([
  [0, 1],
  [1, 0],
]);
t.exponent; // => 2
t.classes; // => [[0], [1]]
t.characters.length; // => 2
```

### Properties and Relations

The sum of the squares of the character degrees equals the group order.

```ts
const t = characterTable([
  [0, 1],
  [1, 0],
]);
const degrees = t.characters.map((row) => row[0].rational().numerator);
degrees.reduce((sum, d) => sum + d * d, 0n); // => 2n
```

## See Also

[`permutationGroup`](../../../functions/combinatorics/n-r/permutationGroup.md)
