# higmanSimsGroupHS

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/sporadic-groups.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/sporadic-groups.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
higmanSimsGroupHS(): SporadicGroupObject
```

**See Also:** [`babyMonsterGroupB`](../a-b/babyMonsterGroupB.md) · [`conwayGroupCo1`](../c-e/conwayGroupCo1.md) · [`conwayGroupCo2`](../c-e/conwayGroupCo2.md) · [`conwayGroupCo3`](../c-e/conwayGroupCo3.md) · [`fischerGroupFi22`](../f-g/fischerGroupFi22.md) · [`fischerGroupFi23`](../f-g/fischerGroupFi23.md) · [`fischerGroupFi24Prime`](../f-g/fischerGroupFi24Prime.md) · [`haradaNortonGroupHN`](haradaNortonGroupHN.md)
<!-- END GENERATED -->

Return the Higman–Sims sporadic simple group HS.

## Details

- `higmanSimsGroupHS()` returns the ATLAS group `HS` of order `44,352,000`.
- It is a second-generation group announced by Higman and Sims in 1967, with minimal Brauer degree 20.
- This is a symbolic descriptor without permutation generators.

## Examples

### Basic Examples

```ts
higmanSimsGroupHS().order; // => 44352000n
higmanSimsGroupHS().atlasName; // => "HS"
```

### Scope

```ts
higmanSimsGroupHS().generation; // => "2nd"
higmanSimsGroupHS().year; // => 1967
```

## See Also

[`mcLaughlinGroupMcL`](mcLaughlinGroupMcL.md) and [`suzukiGroupSuz`](../s-u/suzukiGroupSuz.md) for other second-generation groups.
