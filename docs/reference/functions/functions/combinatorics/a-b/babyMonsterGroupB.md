# babyMonsterGroupB

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/sporadic-groups.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/sporadic-groups.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
babyMonsterGroupB(): SporadicGroupObject
```

**See Also:** [`conwayGroupCo1`](../c-e/conwayGroupCo1.md) · [`conwayGroupCo2`](../c-e/conwayGroupCo2.md) · [`conwayGroupCo3`](../c-e/conwayGroupCo3.md) · [`fischerGroupFi22`](../f-g/fischerGroupFi22.md) · [`fischerGroupFi23`](../f-g/fischerGroupFi23.md) · [`fischerGroupFi24Prime`](../f-g/fischerGroupFi24Prime.md) · [`haradaNortonGroupHN`](../h-m/haradaNortonGroupHN.md) · [`heldGroupHe`](../h-m/heldGroupHe.md)
<!-- END GENERATED -->

Return the Baby Monster sporadic simple group B.

## Details

- `babyMonsterGroupB()` returns the ATLAS group `B`, also written `F_2`, of exact order `4,154,781,481,226,426,191,177,580,544,000,000`.
- It is a third-generation Happy Family group announced by Fischer in 1973, with minimal Brauer degree 4370.
- The descriptor is symbolic: it carries the exact order and factorization but no permutation generators.

## Examples

### Basic Examples

```ts
babyMonsterGroupB().order; // => 4154781481226426191177580544000000n
babyMonsterGroupB().atlasName; // => "B"
```

### Scope

```ts
babyMonsterGroupB().generation; // => "3rd"
babyMonsterGroupB().minimalBrauerDegree; // => 4370
```

## See Also

[`monsterGroupM`](../h-m/monsterGroupM.md) for the largest sporadic group, [`fischerGroupFi24Prime`](../f-g/fischerGroupFi24Prime.md) for another Fischer group, and [`groupOrder`](../f-g/groupOrder.md) for the order field.
