# jankoGroupJ2

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/sporadic-groups.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/sporadic-groups.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
jankoGroupJ2(): SporadicGroupObject
```

**See Also:** [`babyMonsterGroupB`](../a-b/babyMonsterGroupB.md) · [`conwayGroupCo1`](../c-e/conwayGroupCo1.md) · [`conwayGroupCo2`](../c-e/conwayGroupCo2.md) · [`conwayGroupCo3`](../c-e/conwayGroupCo3.md) · [`fischerGroupFi22`](../f-g/fischerGroupFi22.md) · [`fischerGroupFi23`](../f-g/fischerGroupFi23.md) · [`fischerGroupFi24Prime`](../f-g/fischerGroupFi24Prime.md) · [`haradaNortonGroupHN`](haradaNortonGroupHN.md)
<!-- END GENERATED -->

Return the Janko Hall–Janko sporadic simple group J2.

## Details

- `jankoGroupJ2()` returns the ATLAS group `J2` of order `604,800`.
- It is a second-generation Janko group announced in 1968, with minimal Brauer degree 6.
- This is a symbolic descriptor without permutation generators.

## Examples

### Basic Examples

```ts
jankoGroupJ2().order; // => 604800n
jankoGroupJ2().atlasName; // => "J2"
```

### Scope

```ts
jankoGroupJ2().generation; // => "2nd"
jankoGroupJ2().minimalBrauerDegree; // => 6
```

## See Also

[`jankoGroupJ1`](jankoGroupJ1.md), [`jankoGroupJ3`](jankoGroupJ3.md), and [`jankoGroupJ4`](jankoGroupJ4.md) for the other Janko groups.
