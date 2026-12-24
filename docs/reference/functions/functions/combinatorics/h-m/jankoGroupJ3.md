# jankoGroupJ3

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/sporadic-groups.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/sporadic-groups.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
jankoGroupJ3(): SporadicGroupObject
```

**See Also:** [`babyMonsterGroupB`](../a-b/babyMonsterGroupB.md) · [`conwayGroupCo1`](../c-e/conwayGroupCo1.md) · [`conwayGroupCo2`](../c-e/conwayGroupCo2.md) · [`conwayGroupCo3`](../c-e/conwayGroupCo3.md) · [`fischerGroupFi22`](../f-g/fischerGroupFi22.md) · [`fischerGroupFi23`](../f-g/fischerGroupFi23.md) · [`fischerGroupFi24Prime`](../f-g/fischerGroupFi24Prime.md) · [`haradaNortonGroupHN`](haradaNortonGroupHN.md)
<!-- END GENERATED -->

Return the Janko Higman–Janko–McKay sporadic simple group J3.

## Details

- `jankoGroupJ3()` returns the ATLAS group `J3` of order `50,232,960`.
- It is a Pariah group announced by Janko in 1968, with minimal Brauer degree 18.
- This is a symbolic descriptor without permutation generators.

## Examples

### Basic Examples

```ts
jankoGroupJ3().order; // => 50232960n
jankoGroupJ3().atlasName; // => "J3"
```

### Scope

```ts
jankoGroupJ3().generation; // => "Pariah"
jankoGroupJ3().minimalBrauerDegree; // => 18
```

## See Also

[`jankoGroupJ1`](jankoGroupJ1.md), [`jankoGroupJ2`](jankoGroupJ2.md), and [`jankoGroupJ4`](jankoGroupJ4.md) for the other Janko groups.
