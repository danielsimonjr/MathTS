# jankoGroupJ1

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/sporadic-groups.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/sporadic-groups.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
jankoGroupJ1(): SporadicGroupObject
```

**See Also:** [`babyMonsterGroupB`](../a-b/babyMonsterGroupB.md) · [`conwayGroupCo1`](../c-e/conwayGroupCo1.md) · [`conwayGroupCo2`](../c-e/conwayGroupCo2.md) · [`conwayGroupCo3`](../c-e/conwayGroupCo3.md) · [`fischerGroupFi22`](../f-g/fischerGroupFi22.md) · [`fischerGroupFi23`](../f-g/fischerGroupFi23.md) · [`fischerGroupFi24Prime`](../f-g/fischerGroupFi24Prime.md) · [`haradaNortonGroupHN`](haradaNortonGroupHN.md)
<!-- END GENERATED -->

Return the Janko sporadic simple group J1.

## Details

- `jankoGroupJ1()` returns the ATLAS group `J1` of order `175,560`.
- It is a Pariah group announced by Janko in 1965, with minimal Brauer degree 7.
- This is a symbolic descriptor without permutation generators.

## Examples

### Basic Examples

```ts
jankoGroupJ1().order; // => 175560n
jankoGroupJ1().atlasName; // => "J1"
```

### Scope

```ts
jankoGroupJ1().generation; // => "Pariah"
jankoGroupJ1().year; // => 1965
```

## See Also

[`jankoGroupJ2`](jankoGroupJ2.md), [`jankoGroupJ3`](jankoGroupJ3.md), and [`jankoGroupJ4`](jankoGroupJ4.md) for the other Janko groups.
