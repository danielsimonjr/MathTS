# heldGroupHe

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/sporadic-groups.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/sporadic-groups.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
heldGroupHe(): SporadicGroupObject
```

**See Also:** [`babyMonsterGroupB`](../a-b/babyMonsterGroupB.md) · [`conwayGroupCo1`](../c-e/conwayGroupCo1.md) · [`conwayGroupCo2`](../c-e/conwayGroupCo2.md) · [`conwayGroupCo3`](../c-e/conwayGroupCo3.md) · [`fischerGroupFi22`](../f-g/fischerGroupFi22.md) · [`fischerGroupFi23`](../f-g/fischerGroupFi23.md) · [`fischerGroupFi24Prime`](../f-g/fischerGroupFi24Prime.md) · [`haradaNortonGroupHN`](haradaNortonGroupHN.md)
<!-- END GENERATED -->

Return the Held sporadic simple group He.

## Details

- `heldGroupHe()` returns the ATLAS group `He`, also written `F_7`, of order `4,030,387,200`.
- It is a third-generation Happy Family group announced by Held in 1969, with minimal Brauer degree 50.
- This is a symbolic descriptor without permutation generators.

## Examples

### Basic Examples

```ts
heldGroupHe().order; // => 4030387200n
heldGroupHe().atlasName; // => "He"
```

### Scope

```ts
heldGroupHe().generation; // => "3rd"
heldGroupHe().minimalBrauerDegree; // => 50
```

## See Also

[`haradaNortonGroupHN`](haradaNortonGroupHN.md) and [`higmanSimsGroupHS`](higmanSimsGroupHS.md) for other sporadic groups.
