# conwayGroupCo3

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/sporadic-groups.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/sporadic-groups.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
conwayGroupCo3(): SporadicGroupObject
```

**See Also:** [`babyMonsterGroupB`](../a-b/babyMonsterGroupB.md) · [`conwayGroupCo1`](conwayGroupCo1.md) · [`conwayGroupCo2`](conwayGroupCo2.md) · [`fischerGroupFi22`](../f-g/fischerGroupFi22.md) · [`fischerGroupFi23`](../f-g/fischerGroupFi23.md) · [`fischerGroupFi24Prime`](../f-g/fischerGroupFi24Prime.md) · [`haradaNortonGroupHN`](../h-m/haradaNortonGroupHN.md) · [`heldGroupHe`](../h-m/heldGroupHe.md)
<!-- END GENERATED -->

Return the Conway sporadic simple group Co3.

## Details

- `conwayGroupCo3()` returns the ATLAS group `Co3` of order `495,766,656,000`.
- It is a second-generation Conway group announced in 1969, with minimal Brauer degree 22.
- This is a symbolic descriptor without permutation generators.

## Examples

### Basic Examples

```ts
conwayGroupCo3().order; // => 495766656000n
conwayGroupCo3().atlasName; // => "Co3"
```

### Scope

```ts
conwayGroupCo3().generation; // => "2nd"
conwayGroupCo3().minimalBrauerDegree; // => 22
```

## See Also

[`conwayGroupCo1`](conwayGroupCo1.md) and [`conwayGroupCo2`](conwayGroupCo2.md) for the related Conway groups.
