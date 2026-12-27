# conwayGroupCo1

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/sporadic-groups.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/sporadic-groups.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
conwayGroupCo1(): SporadicGroupObject
```

**See Also:** [`babyMonsterGroupB`](../a-b/babyMonsterGroupB.md) · [`conwayGroupCo2`](conwayGroupCo2.md) · [`conwayGroupCo3`](conwayGroupCo3.md) · [`fischerGroupFi22`](../f-g/fischerGroupFi22.md) · [`fischerGroupFi23`](../f-g/fischerGroupFi23.md) · [`fischerGroupFi24Prime`](../f-g/fischerGroupFi24Prime.md) · [`haradaNortonGroupHN`](../h-m/haradaNortonGroupHN.md) · [`heldGroupHe`](../h-m/heldGroupHe.md)
<!-- END GENERATED -->

Return the Conway sporadic simple group Co1.

## Details

- `conwayGroupCo1()` returns the ATLAS group `Co1` of order `4,157,776,806,543,360,000`.
- It is a second-generation Conway group announced in 1969, with minimal Brauer degree 274.
- This is a symbolic descriptor without permutation generators.

## Examples

### Basic Examples

```ts
conwayGroupCo1().order; // => 4157776806543360000n
conwayGroupCo1().atlasName; // => "Co1"
```

### Scope

```ts
conwayGroupCo1().generation; // => "2nd"
conwayGroupCo1().year; // => 1969
```

## See Also

[`conwayGroupCo2`](conwayGroupCo2.md) and [`conwayGroupCo3`](conwayGroupCo3.md) for the smaller Conway groups and [`groupOrder`](../f-g/groupOrder.md) for their orders.
