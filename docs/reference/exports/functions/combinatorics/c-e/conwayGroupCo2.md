# conwayGroupCo2

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/sporadic-groups.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/sporadic-groups.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
conwayGroupCo2(): SporadicGroupObject
```

**See Also:** [`babyMonsterGroupB`](../a-b/babyMonsterGroupB.md) · [`conwayGroupCo1`](conwayGroupCo1.md) · [`conwayGroupCo3`](conwayGroupCo3.md) · [`fischerGroupFi22`](../f-g/fischerGroupFi22.md) · [`fischerGroupFi23`](../f-g/fischerGroupFi23.md) · [`fischerGroupFi24Prime`](../f-g/fischerGroupFi24Prime.md) · [`haradaNortonGroupHN`](../h-m/haradaNortonGroupHN.md) · [`heldGroupHe`](../h-m/heldGroupHe.md)
<!-- END GENERATED -->

Return the Conway sporadic simple group Co2.

## Details

- `conwayGroupCo2()` returns the ATLAS group `Co2` of order `42,305,421,312,000`.
- It is a second-generation Conway group announced in 1969, with minimal Brauer degree 22.
- This is a symbolic descriptor without permutation generators.

## Examples

### Basic Examples

```ts
conwayGroupCo2().order; // => 42305421312000n
conwayGroupCo2().atlasName; // => "Co2"
```

### Scope

```ts
conwayGroupCo2().generation; // => "2nd"
conwayGroupCo2().minimalBrauerDegree; // => 22
```

## See Also

[`conwayGroupCo1`](conwayGroupCo1.md) and [`conwayGroupCo3`](conwayGroupCo3.md) for the related Conway groups.
