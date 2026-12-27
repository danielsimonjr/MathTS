# jankoGroupJ4

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/sporadic-groups.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/sporadic-groups.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
jankoGroupJ4(): SporadicGroupObject
```

**See Also:** [`babyMonsterGroupB`](../a-b/babyMonsterGroupB.md) · [`conwayGroupCo1`](../c-e/conwayGroupCo1.md) · [`conwayGroupCo2`](../c-e/conwayGroupCo2.md) · [`conwayGroupCo3`](../c-e/conwayGroupCo3.md) · [`fischerGroupFi22`](../f-g/fischerGroupFi22.md) · [`fischerGroupFi23`](../f-g/fischerGroupFi23.md) · [`fischerGroupFi24Prime`](../f-g/fischerGroupFi24Prime.md) · [`haradaNortonGroupHN`](haradaNortonGroupHN.md)
<!-- END GENERATED -->

Return the Janko sporadic simple group J4.

## Details

- `jankoGroupJ4()` returns the ATLAS group `J4` of order `86,775,571,046,077,562,880`.
- It is a Pariah group announced by Janko in 1976, with minimal Brauer degree 112.
- This is a symbolic descriptor without permutation generators.

## Examples

### Basic Examples

```ts
jankoGroupJ4().order; // => 86775571046077562880n
jankoGroupJ4().atlasName; // => "J4"
```

### Scope

```ts
jankoGroupJ4().generation; // => "Pariah"
jankoGroupJ4().minimalBrauerDegree; // => 112
```

## See Also

[`jankoGroupJ1`](jankoGroupJ1.md), [`jankoGroupJ2`](jankoGroupJ2.md), and [`jankoGroupJ3`](jankoGroupJ3.md) for the other Janko groups.
